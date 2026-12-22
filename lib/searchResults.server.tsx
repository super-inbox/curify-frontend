import {isLearningArtifactQuery} from './learningSearchIntent';
import {makeSearchExpansionIntent, searchIntentRetrievalQueries} from "./searchExpansionIntent";
import galleryCatalog from "@/public/data/nanobanana.json";
import { createGallerySearchIndex, searchGalleryIndex } from "@/lib/gallerySearch";
import {makeExampleSubjectGate,makeExampleArtifactFit} from './exampleSubjectEvidence';
import SearchTaskHelp from '@/app/[locale]/(public)/search/SearchTaskHelp';
import { searchHelpIntent } from '@/lib/searchTaskHelp';
import { productThreeViewGroups, retrievalQuery, needsConcreteSubject, concreteSubjectText, createSubjectMatcher, subjectGroups, sourceVideoUrl, matchesSubject, matchesCuratedGallery } from "@/lib/searchQuality";
import VideoSourceChooser from "@/app/[locale]/(public)/search/VideoSourceChooser";
import curatedGallery from "@/lib/generated/search-curated-gallery.json";
import { withSearchAttribution } from "@/lib/search-attribution";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import nanoInspiration from "@/public/data/nano_inspiration.json";
import nanoTemplates from "@/public/data/nano_templates.json";
import nanoPromptsMetadata from "@/lib/generated/nanobanana_prompts_metadata.json";
import { nanoPromptsService } from "@/services/nanoPrompts";
import type { NanoPromptBase } from "@/types/nanoPrompts";
import {
  ALL_SUGGESTIONS,
  TIER2_SUGGESTIONS,
  resolveToolDestination,
  type SuggestionEntry,
} from "@/lib/searchIndex";
import { buildNanoFeedCards } from "@/lib/nano_page_data";
import { nanoRegistry } from "@/lib/nano_utils";
import { resolveContentLocale, makeSafeTranslator } from "@/lib/locale_utils";
import { tsToSc } from "@/lib/zh_normalize";
import { getMultiQueryPaths, flattenPaths } from "@/lib/searchRewrite";
import { matchBareWcCountryQuery, matchWcCountryQuery } from "@/lib/wcCountryRouting";
import {
  topIntentChipsFromTopicCounts,
  rankIntentClusters,
  type IntentChip,
} from "@/lib/intent_clusters";
import { buildTemplateTopicsMap, resolveTopics } from "@/lib/topic_resolver";
import { calculateTopicCooccurrence } from "@/lib/topic_cooccurrence";
import {
  isIntentClusterSlug,
  getIntentClusterTopicSet,
  getIntentClusterLabel,
  getIntentCluster,
} from "@/lib/intent_taxonomy";
import { normalizeSearchQuery } from "@/lib/query_normalize";
import { getBusinessOverride, applyBusinessOverride, shouldSkipTopicRedirect } from "@/lib/search_business_override";
import { CONCEPT_SYNONYMS } from "@/lib/template_concept_expansion";
import { findProtectedPhrases, getAnchorTokens } from "@/lib/searchPhraseProtection";
import {
  scoreRecord,
  applyFamilySaturation,
  selectFinalCandidates,
  type FieldHitInfo,
  type ScoredCandidate,
} from "@/lib/relevanceScorer";
import { TOTAL_CANDIDATE_POOL_CAP, PATH_CANDIDATE_CAP, INTENT_RERANK_ENABLED } from "@/lib/relevanceScorerConfig";
import { queryIntentBucket, intentAlignmentDelta } from "@/lib/intentAlignment";
import { subjectUnits, FORMAT_TOKENS } from "@/lib/searchSubject";
import { applyPhraseAliasRules } from "@/lib/query_phrase_aliases";
import { splitPrimaryTokens } from "@/lib/searchTokenSplit";
import SearchResultsClient from "@/app/[locale]/(public)/search/SearchResultsClient";

// Threshold below which we trigger the LLM multi-query expansion path
// (1 original + up to 3 paraphrases + up to 6 decomposition slots).
// Matches the client-side LOW_RESULT_THRESHOLD in SearchResultsClient
// so the tracking boundary stays consistent — both fire on totalResults
// (or initialThinCount, server-side) < 5. Raised from 3 → 5 on
// 2026-06-26 to widen the rescue window for borderline-thin queries
// like compound CJK searches (n=3..4 baseline is still often subjectively
// thin and benefits from decomposition-path coverage).
const LOW_RESULT_THRESHOLD = 5;

// Bots / crawlers we do NOT want triggering paid LLM rewriter calls.
// Observed in Vercel logs hitting /search with garbage queries (bingbot
// querying "MuMu_5.0.11_LxoFNKC 32bit", etc). The rewriter still runs
// for real users — bots just get the empty-result rendering.
const BOT_UA_REGEX = /bot|crawler|spider|claudebot|gptbot|chatgpt|bingbot|googlebot|ahrefs|semrushbot|facebookexternalhit|baiduspider|duckduckbot|yandexbot|sogou|petalbot|applebot|amazonbot|mj12bot|seekport|exabot|datadog|uptimerobot/i;

// Garbage-query heuristic — queries unlikely to map to any creative
// catalog content, so skip the paid LLM rewriter. Looks for: version
// strings (1.2.3), long underscored tokens (LxoFNKC_32bit), file
// extensions, long alphanumeric blobs with no spaces. Real user queries
// don't look like this.
function looksLikeGarbageQuery(q: string): boolean {
  const t = q.trim();
  if (t.length < 2) return true;
  if (/\d+\.\d+\.\d+/.test(t)) return true;                  // 1.2.3 version
  if (/\.[a-z]{2,4}(?:\s|$)/i.test(t)) return true;          // file extension
  if (/_[a-z0-9]{4,}_|_[a-z0-9]{4,}\s|\s[a-z0-9]{4,}_/i.test(t)) return true;  // underscored ID-shape tokens
  if (/^[a-z0-9]{20,}$/i.test(t)) return true;               // long alnum blob
  // Single very long token (no spaces) with mixed case/digits — likely an ID
  if (!/\s/.test(t) && t.length > 25 && /\d/.test(t) && /[A-Z]/.test(t) && /[a-z]/.test(t)) return true;
  return false;
}

// Build once per request — small enough to recompute, big enough we don't want
// to do it inside the inspiration loop.
const SUGGESTION_BY_SLUG = new Map<string, SuggestionEntry>(
  ALL_SUGGESTIONS.map((s) => [s.slug, s])
);
const TIER_2_3_SLUGS = new Set(
  ALL_SUGGESTIONS.filter((s) => s.tier !== 1).map((s) => s.slug)
);
const TEMPLATE_TOPICS = buildTemplateTopicsMap(nanoTemplates as any[]);

// Set of known nano-banana prompt tags (lowercased). Used to decide
// whether to fetch gallery prompts from Redis for the current query.
const NANO_PROMPT_TAG_SET = new Set(
  (nanoPromptsMetadata as { metadata: { tags: { tag: string }[] } }).metadata.tags
    .map((t) => t.tag.toLowerCase())
);

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; within?: string; intent?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q = "" } = await searchParams;
  return {
    title: q ? `"${q}" — Curify Search` : "Search — Curify",
    robots: { index: false, follow: false },
  };
}

// Build a token list for the query that handles three cases:
//   1. Whitespace-separated multi-word queries — each word is a token
//      and we require ALL of them in a blob (AND match).
//   2. Atomic queries (no whitespace) — the whole string is a token.
//   3. CJK queries with no whitespace and >2 chars — fall back to
//      character-bigrams since Chinese isn't space-segmented (e.g. the
//      query "穿搭拆解提示词" produces bigrams 穿搭 / 搭拆 / 拆解 /
//      解提 / 提示 / 示词 that we can match against template blobs).
// Stopwords filtered out before matching so they don't inflate the
// token-count denominator. Conservative — keeps content words like "is".
//
// The second group below is structural meta-words about query shape
// rather than content: queries the search-quality analyst flagged as
// recall failures ("global influence topics", "remote destination
// highlights topics", "China expat lifestyle insights topics:
// english-chinese") all carried these as literal tokens that survived
// strict-AND and dropped recall to zero. Stripping them lets the actual
// content tokens drive the match.
const STOPWORDS = new Set([
  "the", "a", "an", "of", "in", "on", "is", "are", "and", "or",
  "to", "for", "with", "by", "at", "as", "be", "this", "that",
  "的", "了", "和", "及",
  "topic", "topics", "theme", "themes", "category", "categories",
  "insights", "highlights", "guide", "guides",
  // "template" — every inspiration blob below includes `r.id` / `r.template_id`,
  // which is literally `template-<slug>`, so the bare word "template"
  // word-boundary-matches almost every inspiration and silently inflates
  // strict/relaxed hit counts for any query that types the word (e.g.
  // "photocard template", "poster template"). Confirmed via
  // scripts/eval_search.cjs: dropping it changes zero existing eval-set
  // buckets (no query in the 125-query regression set contains the
  // literal word "template") and removes a real false-positive source.
  "template",
]);

// Normalize for substring matching:
//  - lowercase
//  - × (multiplication sign) → x  (so "3x3" finds "3×3")
//  - Traditional Chinese → Simplified  (so "菜單" / "動物 詞彙" find
//    blobs that use the simplified form templates author with)
function normalizeForSearch(s: string): string {
  return tsToSc(s.toLowerCase().replace(/×/g, "x"));
}

function buildSearchTokens(query: string): {
  primary: string[];
  bigrams: string[];
  aliasGroups: string[][];
} {
  const normalizedQuery = normalizeForSearch(query);
  // Delimiter-invariant primary tokens (lib/searchTokenSplit.ts). Splits on
  // whitespace + structural punctuation AND hyphen/underscore, so a user's
  // delimiter choice (`facial-expressions` vs `facial expressions`) never
  // gates recall — the corpus spells compounds both ways and `tokenInBlob`
  // treats a hyphen as a word boundary, so split constituents still match
  // hyphenated corpus. Length-1 ASCII fragments are dropped (t-shirt → shirt).
  let primary = splitPrimaryTokens(normalizedQuery, STOPWORDS);

  // English plural stem: single ASCII primary token ending in `s` gets
  // singularized so `snakes` matches records tagged `snake`. Conservative
  // suffix guard skips already-singular forms (`-ss`, `-us`, `-is`, `-os`,
  // `-as`) so we don't mangle `boss`, `lens`, `analysis`, `chaos`, `bias`.
  // Handles three plural shapes: `-ies` → `-y` (stories → story); `-es`
  // after sibilants (sx/ch/sh/zz) → strip `-es` (boxes → box, wishes →
  // wish); else strip `-s`. A literal-plural record would be missed, but
  // in practice tags lean singular for findability.
  if (primary.length === 1) {
    let t = primary[0];
    if (/^[a-z]+s$/.test(t) && t.length >= 4 && !/(ss|us|is|os|as)$/.test(t)) {
      if (/[bcdfghjklmnpqrtvwz]ies$/.test(t) && t.length >= 5) {
        t = t.slice(0, -3) + "y";
      } else if (/(ches|shes|xes|zzes)$/.test(t) && t.length >= 5) {
        t = t.slice(0, -2);
      } else {
        t = t.slice(0, -1);
      }
      primary[0] = t;
    }
  }

  // Phrase-level protection + alias injection (lib/query_phrase_aliases.ts)
  // — runs on the whitespace-split primary tokens, before the bigram
  // fallback below, so multi-word named entities / compound nouns don't
  // get diluted by their generic constituent words, and so acronyms / CJK
  // substrings can pull in catalog-aligned vocabulary the literal query
  // text doesn't contain. `aliasGroups` are OR-satisfied slots consumed
  // by scoreBlob — they are NOT appended to `primary` as hard-required
  // AND terms (that would only inflate the strict/relaxed denominator).
  const phraseResult = applyPhraseAliasRules(normalizedQuery, primary);
  primary = phraseResult.primary;

  const bigrams: string[] = [];
  if (
    !phraseResult.atomicEntityMatched &&
    primary.length === 1 &&
    /[一-龥]/.test(primary[0]) &&
    primary[0].length >= 2
  ) {
    const w = primary[0];
    for (let i = 0; i < w.length - 1; i++) {
      const bg = w.slice(i, i + 2);
      if (/^[一-龥]{2}$/.test(bg)) bigrams.push(bg);
    }
  }
  // CJK retrieval bridge: a no-whitespace CJK compound that CONTAINS a known
  // FORMAT word (海报 / 图解 / 礼盒 / 样机 …) fails the 3-of-N bigram gate even
  // when we have exactly that format's content — e.g. 咖啡店开业海报 yields 6
  // bigrams but 海报 is only 1 of them (< bigramHitThreshold of 3), so poster
  // records are never retrieved and the query returns zero. `searchSubject.ts`
  // already recognises these format words for *scoring*; here we surface the
  // format word as its own gating token so the relaxed pool actually RETRIEVES
  // format-matching records (the subject bigrams still rank the on-topic ones
  // higher). Only fires for a single CJK token ≥3 chars → ASCII / spaced /
  // short-CJK queries are untouched.
  if (
    primary.length === 1 &&
    /^[一-龥]+$/.test(primary[0]) &&
    primary[0].length >= 3
  ) {
    const w = primary[0];
    const fmts = [...FORMAT_TOKENS].filter(
      (f) => /[一-龥]/.test(f) && f.length >= 2 && f !== w && w.includes(f)
    );
    if (fmts.length > 0) {
      return {
        primary: Array.from(new Set([...primary, ...fmts])),
        bigrams,
        aliasGroups: phraseResult.aliasGroups,
      };
    }
  }

  return { primary, bigrams, aliasGroups: phraseResult.aliasGroups };
}

// Relaxed-mode threshold — only used when strict-AND finds zero hits.
function relaxedPrimaryThreshold(n: number): number {
  if (n <= 1) return 1;
  return Math.ceil(n / 2);
}

// "Enough bigrams matched" threshold, scaled by how many bigrams the
// query produced. 1-bigram (2-char) queries require their single bigram;
// 2-3-bigram queries require 2; 4+-bigram queries require 3 to filter
// trivial overlap matches (e.g. 提示 + 示词 from a "提示词" suffix).
function bigramHitThreshold(n: number): number {
  if (n <= 1) return 1;
  if (n <= 3) return 2;
  return 3;
}

// Token-in-blob check with word boundaries for ASCII tokens.
//   - CJK tokens use substring (Chinese has no word boundaries).
//   - ASCII tokens require non-alnum boundaries on both sides so short
//     queries like "met" don't match inside "metropolitan" / "metallic".
function tokenInBlob(blob: string, t: string): boolean {
  if (!t) return false;
  // Any CJK character → substring (covers bigrams and full CJK tokens).
  if (/[一-龥]/.test(t)) return blob.includes(t);
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let pattern = tokenPatterns.get(t);
  if (!pattern) {
    pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`);
    if (tokenPatterns.size >= 512) tokenPatterns.delete(tokenPatterns.keys().next().value!);
    tokenPatterns.set(t, pattern);
  }
  return pattern.test(blob);
}

// Returns: { primaryHits, bigramHits, allPrimary }
//   allPrimary  → true when every primary token AND every alias group
//                 (see lib/query_phrase_aliases.ts) appears in the blob
//   bigramHits  → number of CJK bigrams that appear (only set when the
//                 primary-token search yielded nothing useful)
//
// `aliasGroups` (from a matched phrase rule) each count as ONE required
// slot, satisfied by ANY member — an OR-within-the-group, AND-across-
// slots semantic. This is what lets a phrase-injected alias (e.g. "ebc"
// -> "enhanced brand content") help a blob match without forcing every
// alias to literally co-occur, which would only make strict/relaxed
// matching harder than the un-expanded query.
function scoreBlob(
  blob: string,
  tokens: { primary: string[]; bigrams: string[]; aliasGroups?: string[][] }
): { primaryHits: number; bigramHits: number; allPrimary: boolean } {
  let primaryHits = 0;
  for (const t of tokens.primary) if (tokenInBlob(blob, t)) primaryHits++;
  const aliasGroups = tokens.aliasGroups ?? [];
  let groupHits = 0;
  for (const group of aliasGroups) {
    if (group.some((alt) => tokenInBlob(blob, alt))) groupHits++;
  }
  let bigramHits = 0;
  for (const t of tokens.bigrams) if (blob.includes(t)) bigramHits++;
  const requiredSlots = tokens.primary.length + aliasGroups.length;
  return {
    primaryHits: primaryHits + groupHits,
    bigramHits,
    allPrimary: primaryHits + groupHits === requiredSlots,
  };
}

// V2-R3 mechanism B: fraction of the ORIGINAL query's required terms
// found in a candidate blob. Required terms are the original query's
// primary tokens for multi-token (typically EN) queries, or the
// original query's bigrams for an unsegmented CJK compound (see
// isMultiTermQuery doc above for why bigrams are the CJK equivalent).
// Always uses the ORIGINAL query's terms/bigrams (never a specific
// rewrite/decomposition path's), matching the existing subjectPresent
// discipline -- a narrow path must not be able to self-satisfy coverage
// for the user's actual query. Returns 1 (trivial full coverage) for a
// genuine single-term query, matching relevanceScorer.ts's expectation
// that single-term queries are unaffected by the coverage gate.
function computeCoverageRatio(
  combinedBlob: string,
  originalPrimaryTokens: string[],
  originalBigrams: string[],
): number {
  if (originalPrimaryTokens.length > 1) {
    const matched = originalPrimaryTokens.filter((t) => tokenInBlob(combinedBlob, t)).length;
    return matched / originalPrimaryTokens.length;
  }
  if (originalBigrams.length > 1) {
    const matched = originalBigrams.filter((b) => combinedBlob.includes(b)).length;
    return matched / originalBigrams.length;
  }
  return 1;
}

const localizedIndex = new Map<string, Promise<{templateSearchBlob: Map<string,string>;templateTitleCategoryBlob:Map<string,string>}>>();
function getLocalizedIndex(locale: string) {
  let cached = localizedIndex.get(locale);
  if (!cached) {
    cached = (async () => {
      const localesToScan = Array.from(new Set([locale, "en", "zh"]));
      type NanoTemplateMessages = Record<
        string,
        {
          category?: string;
          title?: string;
          description?: string;
          content?: { sections?: { what?: string; who?: string } };
        }
      >;
      const templateSearchBlob = new Map<string, string>(); // template_id -> blob
      // Direction 7 / Stage 10 root-cause finding: template-level strict
      // promotion (below) treats a match ANYWHERE in this blob as equally
      // strong evidence, including the long free-text `content.sections.what`
      // "how it works" paragraph. Confirmed live: template-mbti-breakingbad's
      // sections.what literally contains "periodic table typography" / zh
      // "元素周期表排版" (a decorative motif description for a Breaking-Bad-
      // themed MBTI CHARACTER CARD template, unrelated to actual periodic-
      // table educational content) -- this alone strict-matches "periodic
      // table" / "元素周期表" and promotes all 20 of that template's character
      // card inspirations to score=100 strict. templateTitleCategoryBlob
      // captures ONLY the high-signal category+title fields (no long
      // description/how-to text) so the Stage 7/9 scorer can tell "matched
      // via title/category" apart from "matched only via the description
      // prose" for template-promoted records, without changing WHICH
      // templates strict-match (that stays as-is to avoid any recall/zero-
      // result regression -- see 15_BROAD_TEMPLATE_ROOT_CAUSE_ANALYSIS.md).
      const templateTitleCategoryBlob = new Map<string, string>();
      for (const loc of localesToScan) {
        let entries: NanoTemplateMessages = {};
        try {
          entries = (await import(`../messages/${loc}/nano.json`)).default as NanoTemplateMessages;
        } catch {
          continue;
        }
        for (const [tid, e] of Object.entries(entries)) {
          const parts = [
            e?.category,
            e?.title,
            e?.description,
            e?.content?.sections?.what,
            e?.content?.sections?.who,
          ].filter((v): v is string => typeof v === "string" && v.length > 0);
          if (parts.length === 0) continue;
          templateSearchBlob.set(
            tid,
            (templateSearchBlob.get(tid) ?? "") + " " + normalizeForSearch(parts.join(" "))
          );
          const titleCatParts = [e?.category, e?.title].filter(
            (v): v is string => typeof v === "string" && v.length > 0
          );
          if (titleCatParts.length > 0) {
            templateTitleCategoryBlob.set(
              tid,
              (templateTitleCategoryBlob.get(tid) ?? "") + " " + normalizeForSearch(titleCatParts.join(" "))
            );
          }
        }
      }
      // Augment the i18n blob with each template's topic slugs so queries
      // that include a topic keyword (e.g. "flashcards" in "bilingual
      // flashcards") can find templates tagged with that topic even when
      // the exact word doesn't appear in the i18n title/description text.
      for (const [tid, topics] of TEMPLATE_TOPICS) {
        if (topics.length === 0) continue;
        templateSearchBlob.set(
          tid,
          (templateSearchBlob.get(tid) ?? "") + " " + topics.join(" ")
        );
      }
      return {templateSearchBlob,templateTitleCategoryBlob};
    })();
    localizedIndex.set(locale, cached);
    cached.catch(() => localizedIndex.delete(locale));
  }
  return cached;
}
const recordFields = new WeakMap<object, {blob:string; titleBlob:string; topicalBlob:string; localeFields:unknown[]}>();
const recordSubjects = new WeakMap<object, {concrete:string; broad:string}>();
const tokenPatterns = new Map<string, RegExp>();

export async function buildSearchResults({ params, searchParams }: Props, options: { phase?: "initial" | "expanded" | "shell"; onProgress?: (stage: "expanding" | "gallery") => void; onPartial?: (props: import("@/app/[locale]/(public)/search/SearchResultsClient").SearchResultsProps) => void } = {}) {
  // Intent narrowing: chip aggregator (commit 17b56686) sends users to
  // /search?q=<query>&within=<output-type-slug>. Reuses the full /search
  // pipeline (matcher, gallery rail, attribution, low-result tracking) and
  // just filters the matched-template + inspiration result sets to those
  // whose topics include the within slug. The chip itself is rendered as
  // a removable header pill in SearchResultsClient.
  const { locale } = await params;
  const { q = "", within = "", intent = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const helpIntent = searchHelpIntent(q);
  if (helpIntent) return <SearchTaskHelp kind={helpIntent} locale={locale} spanish={/^(hacer|generar) /i.test(q.trim())} />;
  const sourceUrl = sourceVideoUrl(q);
  if (sourceUrl) return <VideoSourceChooser sourceUrl={sourceUrl} locale={locale} />;
  const matchQuery = retrievalQuery(query);
  const hasSubjectConstraint = subjectGroups(query).length > 0;
  const acceptsSubject = createSubjectMatcher(query);
  const requiresConcreteSubject = needsConcreteSubject(query);
  const toolHref = resolveToolDestination(q, locale);
  if (toolHref) redirect(withSearchAttribution(toolHref, q));
  const normalizedQuery = normalizeSearchQuery(q);
  const withinSlug = within.trim().toLowerCase();

  // High-level intent cluster filter (?intent=<cluster-slug>).
  // Validated here; invalid values are silently ignored.
  // Precedence: intent takes priority over within when both are present.
  const rawIntent = intent.trim().toLowerCase();
  const intentSlug = isIntentClusterSlug(rawIntent) ? rawIntent : "";
  // When intent is active, within is suppressed to avoid double-filtering.
  const effectiveWithin = intentSlug ? "" : withinSlug;

  if (!query) redirect(`/${locale}`);

  // Bare "<country>" query for one of the 10 mapped WC nations → redirect
  // straight to /topics/<country>-world-cup. During active WC, dominant
  // intent for bare nation names is WC content (search-evolution data
  // 2026-06-14: argentina/spain/portugal bare queries had 0–66% CTR
  // because /search was returning mixed culture+WC results).
  // ?from_search=<query> on every server-side redirect from /search → /topics
  // gives the topic page a marker to fire a fixed-cardinality CLICK event
  // (content_id='search-redirect', content_type='topic_capsule'). Without
  // this, bare-country redirects bypass /search entirely and look like
  // bucket-D no-click failures in the cycle SQL even though the redirect
  // IS the conversion. See search_cycle5_pull.py + the topic-page
  // SearchRedirectTracker for the attribution pickup.
  const redirectMarker = `?from_search=${encodeURIComponent(query)}`;

  const bareCountrySlug = matchBareWcCountryQuery(query);
  if (bareCountrySlug) {
    redirect(`/${locale}/topics/${bareCountrySlug}-world-cup${redirectMarker}`);
  }

  // "<country> world cup" → if the country has a registered topic page
  // (10 nations currently — see lib/wcCountryRouting.ts), redirect there
  // directly. Keeps the typed-query experience identical to the calendar-
  // card chip click and bypasses LLM rewriter randomness.
  const wcCountrySlug = matchWcCountryQuery(query);
  if (wcCountrySlug) {
    redirect(`/${locale}/topics/${wcCountrySlug}-world-cup${redirectMarker}`);
  }

  const tokens = buildSearchTokens(matchQuery);
  const acceptsExampleSubject = makeExampleSubjectGate(query);
  // Stage 7/9 scorer: protected phrases / subject are evaluated against
  // the USER'S ORIGINAL QUERY, computed once here — not re-derived per
  // retrieval path. A narrow decomposition slot (e.g. output="banner")
  // has its own tiny token set that would trivially "satisfy" subject
  // presence for itself while being irrelevant to what the user actually
  // typed; if every path recomputed its own protected-phrase/subject
  // context, a record found only via that narrow slot could still get
  // credited with subjectPresent=true after merging, masking exactly the
  // kind of collision this scorer exists to catch (confirmed live during
  // implementation testing: a decomposition "banner" slot alone let a
  // Marvel Black Widow card keep subjectPresent=true for the query
  // "black friday banner" even though "black friday" never appeared in
  // its blob). Always scoring against the ORIGINAL query's subject/phrase
  // context, regardless of which path found the record, closes this gap.
  const originalQueryPhraseText = tokens.primary.join(" ");
  const originalProtectedPhrases = findProtectedPhrases(originalQueryPhraseText);
  const originalPrimaryTokensForSubject = tokens.primary;
  // V2-R3 mechanism B inputs (relevanceScorer.ts required-coverage /
  // isolated-hit cap) -- query-level, computed once. A query is
  // "multi-term" when it decomposes into 2+ required terms: 2+
  // whitespace/punctuation-separated primary tokens (EN and similar), or
  // 2+ bigrams for an unsegmented CJK compound (the tokenizer never
  // splits CJK on whitespace, so a query like "新品横幅" is one primary
  // token but 3 bigrams -- bigram coverage is the CJK-consistent
  // equivalent of primary-token coverage for EN). See
  // 05_V2_R3_MINIMAL_FIX_DESIGN.md section 5 / relevanceScorerConfig.ts.
  const isMultiTermQuery =
    originalPrimaryTokensForSubject.length > 1 || tokens.bigrams.length > 1;
  const hasProtectedPhraseQuery = originalProtectedPhrases.length > 0;

  // Pull localized topic displayNames for this locale so e.g. zh "动漫" still
  // resolves to slug "anime". Mirrors the relative-path import style used in
  // i18n/request.ts (the @/ alias doesn't always resolve in dynamic imports).
  // Topic translations live in messages/<locale>/topics.json since the move
  // out of home.json (commit 79776fc) — falling back to the en topics file
  // if the requested locale's file is missing.
  let localizedTopics: Record<string, { displayName?: string }> = {};
  try {
    const topicsFile = (await import(`../messages/${locale}/topics.json`)).default;
    localizedTopics = (topicsFile as any).topics ?? {};
  } catch {
    const topicsFile = (await import(`../messages/en/topics.json`)).default;
    localizedTopics = (topicsFile as any).topics ?? {};
  }

  // Load template-level i18n so non-Latin queries (e.g. zh "反义词") and locale-
  // specific terms can match against template titles / categories / descriptions
  // that don't appear in inspiration data. Always include the user's locale plus
  // en + zh: most templates are zh-authored so zh has the source-of-truth strings,
  // and en is the universal fallback.

  // Two-pass match (strict-AND on primary tokens, then relaxed-OR with a
  // ⌈N/2⌉ threshold, with CJK bigram fallback for unsegmented queries) +
  // strict/relaxed inspiration bucketing are all folded into the
  // scoreQueryTokens helper below. We call it once for the original
  // tokens and once per LLM rewrite, then merge by inspiration id.

  // Topic slug match → go straight to the topic page (reuses all existing
  // infrastructure). Exact match first; if nothing exact, fall back to a
  // single-unambiguous-substring/alias match so query "emotion" resolves
  // to the "emotions" topic and "love" resolves to "relationship" (via
  // its alias) instead of bouncing to the generic search-results page.
  let target = ALL_SUGGESTIONS.find((s) => {
    if (s.href?.startsWith("/tools")) return false;
    if (s.slug === query) return true;
    if (s.label.toLowerCase() === query) return true;
    if ((s.aliases ?? []).some((a) => a.toLowerCase() === query)) return true;
    const localized = localizedTopics[s.slug]?.displayName?.toLowerCase();
    return !!localized && localized === query;
  });
  if (!target) {
    const containsQuery = ALL_SUGGESTIONS.filter((s) => {
      if (s.href?.startsWith("/tools")) return false;
      if (s.slug.includes(query)) return true;
      if (s.label.toLowerCase().includes(query)) return true;
      if ((s.aliases ?? []).some((a) => a.toLowerCase().includes(query))) return true;
      const localized = localizedTopics[s.slug]?.displayName?.toLowerCase();
      return !!localized && localized.includes(query);
    });
    // Only redirect when the substring match is unambiguous (single hit).
    if (containsQuery.length === 1) target = containsQuery[0];
  }
  // Multi-token queries: only redirect when EVERY non-stopword token
  // resolves to a topic AND they all resolve to the SAME topic (rare —
  // e.g. an alias collision). Otherwise the unresolved tokens are
  // content modifiers ("thai food" — `thai` is a cuisine modifier,
  // `food` is a topic; redirecting to /topics/food strips the user's
  // thai-specific intent). Falling through to free-text search lets
  // the page render results that combine all tokens.
  //
  // The previous behavior — redirect when exactly one token resolves
  // to a topic — over-redirected modifier+topic queries like
  // `thai food`, `wedding flowers`, `japanese architecture` where the
  // catalog has rich content for the intersection but the unresolved
  // token (`thai`/`wedding`/`japanese`) was treated as noise.
  if (!target && tokens.primary.length > 1) {
    const tokenMatches = tokens.primary
      .map((tok) =>
        ALL_SUGGESTIONS.find((s) => {
          if (s.href?.startsWith("/tools")) return false;
          if (s.slug === tok) return true;
          if (s.label.toLowerCase() === tok) return true;
          if ((s.aliases ?? []).some((a) => a.toLowerCase() === tok)) return true;
          const localized = localizedTopics[s.slug]?.displayName?.toLowerCase();
          return !!localized && localized === tok;
        })
      );
    const allResolved = tokenMatches.every((s): s is SuggestionEntry => !!s);
    const allSame =
      allResolved &&
      tokenMatches.length > 0 &&
      tokenMatches.every((s) => s!.slug === tokenMatches[0]!.slug);
    if (allSame) target = tokenMatches[0]!;
  }
  // searchFallback entries (nano-banana prompt tags) intentionally do NOT
  // redirect — they should land on this page so the user sees templates,
  // template examples, and gallery prompts side-by-side.
  //
  // Similarly, skip the topic redirect when a Business Override exists for
  // this query: the search page's multi-intent chips and filtering provide
  // a richer experience than the static topic page.  This ensures "cat" and
  // "cats" (which normalizes to "cat") follow the same routing policy.
  if (target && !target.searchFallback && !shouldSkipTopicRedirect(q)) {
    redirect(withSearchAttribution(target.href ? `/${locale}${target.href}` : `/${locale}/topics/${target.slug}`, query));
  }

  // Resolve navigation first, then let the browser start all three workloads.
  // Bots retain server-rendered results; people get a visible loading shell.
  if(options.phase==='shell'&&!BOT_UA_REGEX.test((await headers()).get('user-agent')??'')){
    // The local index has no remote dependencies. Include its results in the
    // first response instead of paying for a separate cold API route compile.
    options = {...options, phase:'initial'};
  }
  const {templateSearchBlob, templateTitleCategoryBlob} = await getLocalizedIndex(locale);

  type InspRecord = {
    id: string;
    template_id: string;
    asset: { preview_image_url: string; image_url: string };
    params?: Record<string, unknown>;
    locales?: Record<string, { title?: string; category?: string }>;
    tags?: string[];
    topics?: string[];
    // Hidden synonyms list — fed into the search blob, never user-visible.
    // Populated by scripts/enrich_search_aliases.cjs (gpt-4o-mini) for
    // cross-language terms users type that don't appear in title/params
    // (e.g. zh "鲜花" on a herbal-lily record).
    search_aliases?: string[];
  };

  // Free-text match across id, template_id, tags, params (e.g. character_name,
  // art_style), and per-locale title/category — covers long-tail terms like
  // "wukong" or "paper cutting" that exist in the data but not in tags.
  // Also include inspirations whose parent template's i18n matched the query
  // (so e.g. zh "反义词" surfaces all examples under the chinese-verb-opposite
  // template even though the inspiration records themselves have no zh tags).
  // Score every inspiration once; bucket into strict and relaxed pools.
  // Surface strict alone if it's non-empty (precision); otherwise fall
  // back to the relaxed pool. Mirrors the template-i18n two-pass.
  type ScoredInspiration = {
    rec: InspRecord;
    score: number;
    strict: boolean;
    fields: FieldHitInfo;
  };

  // Direction 6 (phrase protection, scoring half) + Stage 7/9 unified
  // scorer input. Given the ALREADY-COMPUTED title/tags blobs for a
  // candidate plus the query's protected phrases, derive the FieldHitInfo
  // the scorer needs. Kept as a small pure helper so both the template-
  // promoted fast path and the per-inspiration path can share it.
  function deriveFieldHits(
    titleBlob: string,
    tagsBlob: string,
    paramsOnlyMatch: boolean,
    s: ReturnType<typeof scoreBlob>,
    callTokens: ReturnType<typeof buildSearchTokens>,
    protectedPhrases: string[],
    fullQueryPhrase: string,
    originalPrimaryTokens: string[],
    originalBigrams: string[],
  ): FieldHitInfo {
    const combined = titleBlob + " " + tagsBlob;
    const titleScore = scoreBlob(titleBlob, callTokens);
    const tagsScore = scoreBlob(tagsBlob, callTokens);
    const titleHit = titleScore.allPrimary || titleScore.bigramHits > 0;
    const tagsHit = tagsScore.allPrimary || tagsScore.bigramHits > 0;
    // Substring-only: the sole match evidence is the CJK bigram fallback
    // with zero real primary-token hits — the highest-risk collision
    // shape for unsegmented Chinese queries (see 02_PRODUCTION_SEARCH_CODE_AUDIT.md).
    const substringOnly = s.primaryHits === 0 && s.bigramHits > 0;
    // Exact phrase: a protected phrase, or (for multi-token queries) the
    // full query text itself, appears verbatim in the high-signal blob —
    // not just "every token present somewhere."
    let exactPhraseHit = protectedPhrases.some((p) => combined.includes(p));
    if (!exactPhraseHit && fullQueryPhrase.includes(" ")) {
      exactPhraseHit = combined.includes(fullQueryPhrase);
    }
    // Subject presence: for a protected-phrase query, the subject IS the
    // phrase. Otherwise, approximate the "core noun" as the longest
    // ORIGINAL-QUERY primary token (a deliberately simple, explainable
    // heuristic — see 08_RELEVANCE_SCORER_DESIGN.md for why a full
    // dependency-parse-grade subject detector is out of scope for a
    // lightweight text scorer). Deliberately uses originalPrimaryTokens
    // (the user's actual query), NOT callTokens (this specific path's
    // possibly much narrower text) — same reasoning as the protected-
    // phrase case above: a narrow decomposition slot must not be able to
    // self-satisfy subject presence for an unrelated original query.
    // Confirmed live during implementation testing: without this,
    // "plush pillow" surfaced unrelated Chinese solar-term / paper-
    // cutting content in the top 5 because a generic decomposition slot
    // happened to share a tag with those records.
    let subjectPresent: boolean;
    if (protectedPhrases.length > 0) {
      const anchors = getAnchorTokens(protectedPhrases);
      subjectPresent =
        protectedPhrases.some((p) => combined.includes(p)) ||
        anchors.some((a) => tokenInBlob(combined, a));
    } else {
      // Fix B (2026-07-21, Cluster B / 笔袋) + Cluster-A format-word fix
      // (2026-07-22, wine label / 字母海报 / 巧克力礼盒 / 人体图解): derive the
      // subject unit(s) from the ORIGINAL query with FORMAT/output words removed
      // (see lib/searchSubject.ts). This replaces the old "longest ORIGINAL
      // primary token = subject" heuristic, which for "head-noun + format"
      // queries picked the FORMAT word (label > wine, 海报, 礼盒, 图解) and let
      // wrong-sense content that merely carried the format word read as
      // subject-present. subjectUnits() keeps Fix B's strictness for
      // single-concept CJK compounds (require the whole token, not a partial
      // bigram) and, per the design note above, uses the user's actual query
      // tokens — NOT this path's possibly-narrower callTokens — so a decomposition
      // slot cannot self-satisfy the subject for an unrelated original query.
      const subj = subjectUnits(originalPrimaryTokens, originalBigrams, fullQueryPhrase);
      subjectPresent = subj.some((u) => tokenInBlob(combined, u));
    }
    const coverageRatio = computeCoverageRatio(combined, originalPrimaryTokens, originalBigrams);
    return {
      titleHit,
      tagsHit,
      paramsOnlyHit: paramsOnlyMatch,
      exactPhraseHit,
      substringOnly,
      subjectPresent,
      coverageRatio,
    };
  }

  // Inner scorer extracted so the LLM-rewrite path below can call it
  // again per rewrite without duplicating the strict/relaxed two-pass.
  // Returns { scored, strictTplMatches, matchedTplIdsByI18n } for the
  // given tokens — caller merges across multiple calls when needed.
  //
  // `promoteAllUnderStrictTpl`:
  //   - true  (default for the original-query pass): when a template's
  //     blob strict-matches, ALL its inspirations are promoted to
  //     score=100 strict. Gives broad recall: a query like "character"
  //     that matches template-mbti-marvel's blob surfaces every Marvel
  //     MBTI inspiration even if the literal token isn't in each one.
  //   - false (for rewrite-pass scoring): inspirations must match the
  //     query tokens IN THEIR OWN BLOB to be promoted. Stops a rewrite
  //     like "watercolor flowers" from surfacing every inspiration
  //     under a watercolor template, regardless of whether the specific
  //     instance depicts flowers. Precision over recall — the right
  //     trade for the rewrite path, because the rewrite is already a
  //     reach beyond the original query.
  function scoreQueryTokens(
    tokens: ReturnType<typeof buildSearchTokens>,
    promoteAllUnderStrictTpl: boolean = true,
  ) {
    const bigramThr = bigramHitThreshold(tokens.bigrams.length);
    // Alias groups count toward the same denominator scoreBlob uses
    // (tokens.primary.length + aliasGroups.length) so the relaxed
    // threshold stays consistent with what "required slots" actually
    // means once phrase-injected alias groups are in play.
    const relaxedThr = relaxedPrimaryThreshold(
      tokens.primary.length + tokens.aliasGroups.length
    );

    const strictTpl = new Set<string>();
    const relaxedTpl = new Set<string>();
    for (const [tid, blob] of templateSearchBlob) {
      if (hasSubjectConstraint && !acceptsSubject(blob)) continue;
      const s = scoreBlob(blob, tokens);
      if (s.allPrimary || s.bigramHits >= bigramThr) {
        strictTpl.add(tid);
      } else if (s.primaryHits >= relaxedThr && relaxedThr > 0) {
        relaxedTpl.add(tid);
      }
    }
    // Templates rail uses strict-match only (relaxedTpl is built but
    // intentionally NOT used here). Falling back to relaxed at the
    // template-i18n level surfaces templates that share ONE token with
    // a multi-token query — e.g. `world cup` would pull
    // template-watercolor-world-map-illustration because "world"
    // alone hits the description. Relevant templates still surface via
    // matchedTemplateIds (templates owning strict-matched inspirations),
    // so this only drops the false-positive long tail.
    const tplByI18n = strictTpl;
    // relaxedTpl intentionally unused — kept for the strict-vs-relaxed
    // bookkeeping that downstream callers (rewriter merge) might depend on.
    void relaxedTpl;

    const scored: ScoredInspiration[] = [];
    // Pre-compute query-token set for the compound-noun guard below.
    const queryTokenSet = new Set(tokens.primary);
    // Stage 7/9 scorer inputs: deliberately use the OUTER-SCOPE
    // originalProtectedPhrases / originalQueryPhraseText (the user's
    // actual typed query) here, NOT a recomputation from this call's
    // own `tokens` — see the comment at their definition above for why
    // (a narrow decomposition slot like output="banner" must not be
    // able to satisfy "black friday"'s protected-phrase/subject check
    // just because it has no phrase concept of its own).
    for (const r of nanoInspiration as InspRecord[]) {
      if (!acceptsExampleSubject(r, templateTitleCategoryBlob.get(r.template_id) ?? "", hasSubjectConstraint)) continue;
      let subjects = recordSubjects.get(r);
      if (!subjects) {
        subjects = {concrete: concreteSubjectText(r), broad: JSON.stringify([r.locales, r.search_aliases, r.params, r.tags])};
        recordSubjects.set(r, subjects);
      }
      if (hasSubjectConstraint && !acceptsSubject(requiresConcreteSubject ? subjects.concrete : subjects.broad)) continue;
      // Per-inspiration blobs, computed unconditionally (both the
      // template-promoted and standard branches below need them --
      // V2-R3 mechanism A requires the template-promoted branch to be
      // able to evaluate each sibling's OWN evidence, not just the
      // template's).
      let cachedFields = recordFields.get(r);
      if (!cachedFields) {
      const localeFields = Object.values(r.locales ?? {}).flatMap((l) => [
        l?.title,
        l?.category,
      ]);
      // Merged-signal blob — mirrors `lib/nano_example_utils.ts` "more like
      // this" (tags ∪ topics ∪ parent-template topics). Keeps /search and
      // example-detail recommendations aligned on the same signal set.
      // resolveTopics merges and deduplicates inspiration + template topics.
      const { mergedTopics } = resolveTopics(r, TEMPLATE_TOPICS);
      const blob = normalizeForSearch(
        [
          r.id,
          r.template_id,
          ...(r.tags ?? []),
          ...mergedTopics,
          ...(r.search_aliases ?? []),
          ...Object.values(r.params ?? {}),
          ...localeFields,
        ]
          .filter((v): v is string => typeof v === "string" && v.length > 0)
          .join(" ")
      );
      // titleBlob / tagsBlob: the same field split the scorer uses to
      // tell "matched in a high-signal field" from "matched only via a
      // low-signal params dump" — hoisted out of the demoteToRelaxed
      // guard below (previously computed conditionally) so every scored
      // record, not just borderline ones, gets real field-hit info fed
      // to the Stage 7/9 unified scorer instead of a placeholder.
      const titleBlob = normalizeForSearch(
        localeFields.filter((v): v is string => typeof v === "string" && v.length > 0).join(" ")
      );
      const topicalBlob = normalizeForSearch(
        [
          r.template_id,
          ...(r.tags ?? []),
          ...mergedTopics,
          ...(r.search_aliases ?? []),
        ]
          .filter((v): v is string => typeof v === "string" && v.length > 0)
          .join(" ")
      );
        cachedFields = {blob, titleBlob, topicalBlob, localeFields};
        recordFields.set(r, cachedFields);
      }
      const {blob, titleBlob, topicalBlob, localeFields} = cachedFields;
      const s = scoreBlob(blob, tokens);
      if (promoteAllUnderStrictTpl && strictTpl.has(r.template_id)) {
        // Template-level strict promotion: broad-recall path (see doc
        // comment above) -- retrieval/promotion itself is UNCHANGED (an
        // inspiration is still promoted whenever its template strict-
        // matches anywhere in the full blob, preserving recall / not
        // risking a new zero-result case). What changed (Stage 10 root-
        // cause fix) is the SCORING evidence: previously this branch
        // hardcoded titleHit/tagsHit/subjectPresent=true unconditionally,
        // which meant a match buried in the template's long free-text
        // `content.sections.what` "how it works" prose scored identically
        // to a match in the title/category. Confirmed live: template-
        // mbti-breakingbad's sections.what literally contains "periodic
        // table typography" (a decorative motif description, not
        // periodic-table content), which strict-matched "periodic table"
        // / "元素周期表" and promoted all 20 Breaking-Bad character cards
        // with no scoring penalty at all — see
        // 15_BROAD_TEMPLATE_ROOT_CAUSE_ANALYSIS.md.
        //
        // V2-R3 mechanism A (per-inspiration re-scoring): the residual
        // defect Direction 7 above did NOT fix is that titleHit/
        // subjectPresent were still computed at the TEMPLATE level (the
        // SAME value copied onto every sibling under the template) and
        // tagsHit was unconditionally hardcoded true for every sibling
        // regardless of that sibling's own content. Fix: evaluate each
        // sibling against its OWN title/tags blob (the exact same
        // titleBlob/topicalBlob the non-template branch below already
        // uses) via the shared deriveFieldHits helper. Two-tier fallback:
        //   - Tier 1 (used whenever the sibling has ANY own descriptive
        //     content -- own locale title/category, own tags, own
        //     topics, or own search_aliases): score against that own
        //     content ONLY. A genuinely on-topic sibling still scores
        //     exactly as it does today (its own blob matches); an
        //     unrelated sibling under the same promoted template no
        //     longer inherits the template's flat score.
        //   - Tier 2 (safe fallback, ONLY when the sibling has ZERO own
        //     descriptive content at all): fall back to today's
        //     template-level evidence so a genuinely content-less record
        //     is not unfairly zeroed out just for lacking metadata.
        // Retrieval/inclusion is untouched either way -- every sibling
        // is still pushed to `scored` with score:100 (base_retrieval
        // stays capped at 20 regardless of tier), preserving Direction 1
        // existence-floor recall. Only the FIELD evidence that feeds
        // scoreRecord's title/tags/subject/coverage terms changes.
        const tplTitleCatBlob = templateTitleCategoryBlob.get(r.template_id) ?? "";
        let tplExactPhraseHit = originalProtectedPhrases.some((p) => tplTitleCatBlob.includes(p));
        if (!tplExactPhraseHit && originalQueryPhraseText.includes(" ")) {
          tplExactPhraseHit = tplTitleCatBlob.includes(originalQueryPhraseText);
        }
        const tplTitleHit =
          scoreBlob(tplTitleCatBlob, tokens).allPrimary ||
          scoreBlob(tplTitleCatBlob, tokens).bigramHits > 0;
        let tplSubjectPresent: boolean;
        if (originalProtectedPhrases.length > 0) {
          const anchors = getAnchorTokens(originalProtectedPhrases);
          tplSubjectPresent =
            originalProtectedPhrases.some((p) => tplTitleCatBlob.includes(p)) ||
            anchors.some((a) => tokenInBlob(tplTitleCatBlob, a));
        } else if (originalPrimaryTokensForSubject.length <= 1) {
          tplSubjectPresent = tplTitleHit;
        } else {
          const subjectToken = [...originalPrimaryTokensForSubject].sort(
            (a, b) => b.length - a.length
          )[0];
          tplSubjectPresent = tokenInBlob(tplTitleCatBlob, subjectToken);
        }
        const templateFallbackFields: FieldHitInfo = {
          titleHit: tplTitleHit,
          tagsHit: true, // the full blob (tags/topics/description) did strict-match by definition
          paramsOnlyHit: false,
          exactPhraseHit: tplExactPhraseHit,
          substringOnly: false,
          subjectPresent: tplSubjectPresent,
          coverageRatio: computeCoverageRatio(
            tplTitleCatBlob,
            originalPrimaryTokensForSubject,
            tokens.bigrams
          ),
        };
        const hasOwnContent =
          localeFields.some((v): v is string => typeof v === "string" && v.length > 0) ||
          (r.tags?.length ?? 0) > 0 ||
          (r.topics?.length ?? 0) > 0 ||
          (r.search_aliases?.length ?? 0) > 0;
        const fieldsForSibling = hasOwnContent
          ? deriveFieldHits(
              titleBlob,
              topicalBlob,
              false,
              s,
              tokens,
              originalProtectedPhrases,
              originalQueryPhraseText,
              originalPrimaryTokensForSubject,
              tokens.bigrams,
            )
          : templateFallbackFields;
        scored.push({
          rec: r,
          score: 100,
          strict: true,
          fields: fieldsForSibling,
        });
        continue;
      }
      // Compound-noun precision guard: a single-token ASCII query that hits
      // an inspiration ONLY because the token is one word inside a multi-word
      // param value (e.g. `snake` matching `plant_name: "snake plant"`) gets
      // demoted to relaxed unless the topical fields (template_id, tags,
      // search_aliases) also carry the token. Phrase-collision matches are
      // the main precision bug for short single-word queries against
      // param-rich templates (houseplants, fashion, food).
      let demoteToRelaxed = false;
      let paramsOnlyMatch = false;
      if ((s.allPrimary || s.bigramHits >= bigramThr) && !strictTpl.has(r.template_id)) {
        const topicalScore = scoreBlob(topicalBlob, tokens);
        const topicalStrict =
          topicalScore.allPrimary || topicalScore.bigramHits >= bigramThr;
        if (!topicalStrict) {
          // Topical fields don't carry the query — check whether any param
          // value matches as a whole phrase (its tokens are a subset of the
          // query tokens). Query "snake plant" vs param "snake plant" → ok;
          // query "snake" vs param "snake plant" → demote.
          let paramWholePhrase = false;
          for (const pv of Object.values(r.params ?? {})) {
            if (typeof pv !== "string" || !pv) continue;
            const pvTokens = normalizeForSearch(pv).split(/\s+/).filter(Boolean);
            if (pvTokens.length === 0) continue;
            if (pvTokens.every((tok) => queryTokenSet.has(tok))) {
              paramWholePhrase = true;
              break;
            }
          }
          if (!paramWholePhrase) demoteToRelaxed = true;
          else paramsOnlyMatch = true;
        }
      }
      const fields = deriveFieldHits(
        titleBlob,
        topicalBlob,
        paramsOnlyMatch,
        s,
        tokens,
        originalProtectedPhrases,
        originalQueryPhraseText,
        originalPrimaryTokensForSubject,
        tokens.bigrams,
      );
      if ((s.allPrimary || s.bigramHits >= bigramThr) && !demoteToRelaxed) {
        scored.push({ rec: r, score: s.primaryHits + s.bigramHits, strict: true, fields });
      } else if (s.primaryHits >= relaxedThr && relaxedThr > 0) {
        scored.push({ rec: r, score: s.primaryHits, strict: false, fields });
      }
    }
    return { scored, strictTpl, tplByI18n };
  }

  let baseResult = scoreQueryTokens(tokens);
  const templateIdsFromOriginal = new Set(baseResult.tplByI18n);
  const originalIds = new Set(baseResult.scored.map(item => item.rec.id));
  const deterministicPaths = searchIntentRetrievalQueries(query).filter(path => path !== query);
  const deterministicRecords = new Map(baseResult.scored.map(item => [item.rec.id, item]));
  for (const path of deterministicPaths) {
    const result = scoreQueryTokens(buildSearchTokens(path), false);
    for (const item of result.scored) {
      const prior = deterministicRecords.get(item.rec.id);
      if (!prior || (!originalIds.has(item.rec.id) && item.score > prior.score)) deterministicRecords.set(item.rec.id, item);
    }
    for (const id of result.strictTpl) baseResult.strictTpl.add(id);
    for (const id of result.tplByI18n) baseResult.tplByI18n.add(id);
  }
  baseResult.scored = [...deterministicRecords.values()];
  // Track the union of strict-template matches (any pass) and the union
  // of i18n-template matches (any pass) — drives matchedTemplates below.
  let strictTemplateMatchesUnion = new Set(baseResult.strictTpl);
  let matchedTemplateIdsByI18nUnion = new Set(baseResult.tplByI18n);
  // Direction 5: templates matched by the ORIGINAL query pass are always
  // kept (same "original results are a floor" invariant as Direction 1,
  // applied to the template rail). Templates matched ONLY via rewrite/
  // decomposition expansion are tracked separately so their contribution
  // to the rail can be capped below instead of flooding it unconditionally
  // — confirmed live on V0 that this rail is otherwise uncapped (e.g.
  // "coffee cup" matched 284/335 templates, see 07_V0_TARGET_CASE_RECONFIRMATION.csv).
  const templateIdsFromExtraPaths = new Map<string, number>(); // tid -> path count
  // Initial inspirations + post-rewrite merge target. The merge uses a
  // by-id map so the highest score per record wins across passes.
  const inspirationById = new Map<string, ScoredInspiration>();
  for (const s of baseResult.scored) inspirationById.set(s.rec.id, s);
  // Direction 2: record which retrieval path(s) contributed each result
  // (original / rewrite:<text> / decomposition:<slot>) for explainability.
  const sourcePathsById = new Map<string, Set<string>>();
  for (const s of baseResult.scored) sourcePathsById.set(s.rec.id, new Set(["original"]));

  function mergeFields(a: FieldHitInfo, b: FieldHitInfo): FieldHitInfo {
    return {
      titleHit: a.titleHit || b.titleHit,
      tagsHit: a.tagsHit || b.tagsHit,
      paramsOnlyHit: a.paramsOnlyHit || b.paramsOnlyHit,
      exactPhraseHit: a.exactPhraseHit || b.exactPhraseHit,
      substringOnly: a.substringOnly && b.substringOnly,
      subjectPresent: a.subjectPresent || b.subjectPresent,
      // V2-R3 mechanism B: keep the BETTER (higher) coverage seen across
      // paths -- a record two independent paths converge on is at least
      // as well-covered as either path alone found it.
      coverageRatio: Math.max(a.coverageRatio, b.coverageRatio),
    };
  }

  // P0.2 multi-query retrieval — when the original query returns thin
  // results (< LOW_RESULT_THRESHOLD), expand to up to 8 retrieval paths:
  //   1   original (already run as baseResult)
  //   2-4 LLM paraphrase rewrites
  //   5-? decomposition slots (subject / style / scene / output / era / mood)
  // Each path is re-scored independently and unioned by record id (max
  // score wins). Records hit by MULTIPLE paths get a multi-hit boost —
  // hits-across-paths is the natural relevance signal that records
  // covering several facets of the query should outrank records that
  // only matched one decomposition slot. The boost is small (+8% per
  // extra hit, capped) so it adjusts ordering without flipping a
  // record's strict/relaxed gate.
  //
  // We do NOT redirect to a topic page even if a rewrite/decomp slot
  // matches one — that would override the user's intent.
  let usedRewrites: string[] = [];
  let galleryExpansionPaths: string[] = [];
  let gallerySubject = "";
  let usedPathsCount = 1;  // original always counts
  const pathHitsById = new Map<string, number>();
  // Baseline records (hit by the original query) each count as one path.
  for (const s of baseResult.scored) pathHitsById.set(s.rec.id, 1);

  const initialThinCount =
    baseResult.scored.filter((s) => s.strict).length +
    matchedTemplateIdsByI18nUnion.size;
  // Gate the paid LLM call on (a) thin results, (b) non-bot UA,
  // (c) query doesn't look like garbage (version strings, file IDs,
  // long alphanumeric blobs typical of crawler scrape attempts).
  const ua = (await headers()).get("user-agent") ?? "";
  const isBot = BOT_UA_REGEX.test(ua);
  const isGarbage = looksLikeGarbageQuery(query);
  const needsRewrite = initialThinCount < LOW_RESULT_THRESHOLD && query.length >= 2 && !isBot && !isGarbage;
  if (
    options.phase !== "initial" && initialThinCount < LOW_RESULT_THRESHOLD &&
    query.length >= 2 &&
    !isBot &&
    !isGarbage
  ) {
    options.onProgress?.("expanding");
    const multi = await getMultiQueryPaths(query);
    // Three-view output is mandatory, not a loose style hint. Discard
    // decomposed subject-only and perspective rewrites for this audited family.
    const preserveThreeView = productThreeViewGroups(query).length > 0;
    const extraPaths = flattenPaths(query, multi).filter(path => !preserveThreeView || acceptsSubject(path));
    galleryExpansionPaths = extraPaths;
    gallerySubject = multi.decomposition.subject?.trim() ?? "";
    if (extraPaths.length > 0) {
      const rewriteSet = new Set(multi.rewrites.map((r) => r.trim().toLowerCase()));
      for (const path of extraPaths) {
        const pathLabel = rewriteSet.has(path.trim().toLowerCase())
          ? `rewrite:${path}`
          : `decomposition:${path}`;
        const pathTokens = buildSearchTokens(path);
        // Inspiration-level matching only for expanded paths — see the
        // promoteAllUnderStrictTpl=false branch in scoreQueryTokens.
        // Stops "watercolor flowers" from auto-promoting every
        // inspiration under any watercolor template.
        const pathResult = scoreQueryTokens(pathTokens, false);
        for (const id of pathResult.strictTpl) strictTemplateMatchesUnion.add(id);
        // Direction 5: templates contributed ONLY by this rewrite/decomp
        // path (not already backed by the original query) are tracked
        // with a per-template path count, capped below rather than
        // added to the rail unconditionally.
        for (const id of pathResult.tplByI18n) {
          matchedTemplateIdsByI18nUnion.add(id);
          if (!templateIdsFromOriginal.has(id)) {
            templateIdsFromExtraPaths.set(id, (templateIdsFromExtraPaths.get(id) ?? 0) + 1);
          }
        }
        // Direction 5: cap how many NEW (not already in the pool)
        // candidates a single path may contribute. A path that already
        // hits records already in the pool (agreement, good) is never
        // capped; only its contribution of brand-new records is capped —
        // this is what stops one over-broad path from dumping hundreds
        // of unrelated new candidates while still letting genuine
        // cross-path agreement boost existing candidates freely.
        let newFromThisPath = 0;
        for (const s of pathResult.scored) {
          const prev = inspirationById.get(s.rec.id);
          if (!prev && newFromThisPath >= PATH_CANDIDATE_CAP) continue;
          if (!prev) newFromThisPath++;
          if (!prev || s.score > prev.score || (s.strict && !prev.strict)) {
            const mergedFields = prev ? mergeFields(prev.fields, s.fields) : s.fields;
            inspirationById.set(s.rec.id, { ...s, fields: mergedFields });
          } else {
            // Lower-scoring pass still contributes field evidence.
            inspirationById.set(s.rec.id, { ...prev, fields: mergeFields(prev.fields, s.fields) });
          }
          pathHitsById.set(s.rec.id, (pathHitsById.get(s.rec.id) ?? 0) + 1);
          const existing = sourcePathsById.get(s.rec.id) ?? new Set<string>();
          existing.add(pathLabel);
          sourcePathsById.set(s.rec.id, existing);
        }
      }
      usedRewrites = multi.rewrites.filter(path => !preserveThreeView || acceptsSubject(path));
      usedPathsCount = 1 + extraPaths.length;
    }
  }
  // NOTE: the old multiplicative "+8% per extra path, capped +40%" boost
  // has been removed — cross-path agreement is now a scorer input
  // (relevanceScorer.ts path_agreement, driven by pathHitsById below)
  // instead of a raw score multiplier, consistent with Direction 5's
  // requirement that "某条宽泛路径不能靠候选数量主导" (a broad path can't
  // dominate purely by candidate count / hit count).

  // Concept-expansion secondary pass — surfaces templates whose blobs contain
  // semantically-related terms rather than the exact query tokens. Only targets
  // the template rail (matchedTemplateIdsByI18nUnion); inspirations are not
  // affected. Runs when the strict template set is thin (< 10) AND at least
  // one query token has registered synonyms in CONCEPT_SYNONYMS.
  //
  // Matching rule: for each query token T build an "expanded set" {T} ∪
  // CONCEPT_SYNONYMS[T]; a template qualifies when its blob contains at least
  // one member of EVERY expanded set (per-token OR, cross-token AND).
  {
    const EXPANSION_THRESHOLD = 10;
    const EXPANSION_CAP = 12;
    if (matchedTemplateIdsByI18nUnion.size < EXPANSION_THRESHOLD) {
      const tokenSet = new Set(tokens.primary);
      const expandedSets = tokens.primary.map((tok) => {
        const entry = CONCEPT_SYNONYMS[tok];
        if (!entry) return [tok];
        // Suppress this expansion when a co-signal in the query overrides
        // the default semantic (e.g. "korean" + "flashcards" → language, not cuisine).
        const suppressed = entry.suppressWhen?.some((sw) => tokenSet.has(sw)) ?? false;
        return suppressed ? [tok] : [tok, ...entry.synonyms];
      });
      const hasAnyExpansion = expandedSets.some((s) => s.length > 1);
      if (hasAnyExpansion) {
        let added = 0;
        for (const [tid, blob] of templateSearchBlob) {
          if (matchedTemplateIdsByI18nUnion.has(tid)) continue;
          if (expandedSets.every((termSet) => termSet.some((t) => tokenInBlob(blob, t)))) {
            matchedTemplateIdsByI18nUnion.add(tid);
            if (++added >= EXPANSION_CAP) break;
          }
        }
      }
    }
  }

  // Direction 5 (template rail flooding fix): templates matched by the
  // ORIGINAL query pass are always kept in full (floor invariant). Extra
  // templates contributed ONLY by rewrite/decomposition paths are capped
  // at TOTAL_CANDIDATE_POOL_CAP total (same cap used for inspirations),
  // prioritized by how many distinct paths independently matched them —
  // directly targets the confirmed live-V0 flooding case (coffee cup:
  // 284/335 templates matched via 5 rewrite/decomp paths, see
  // 07_V0_TARGET_CASE_RECONFIRMATION.csv SUB_01).
  if (templateIdsFromExtraPaths.size > 0) {
    const budget = Math.max(0, TOTAL_CANDIDATE_POOL_CAP - templateIdsFromOriginal.size);
    const rankedExtras = [...templateIdsFromExtraPaths.entries()].sort((a, b) => b[1] - a[1]);
    const keptExtras = new Set(rankedExtras.slice(0, budget).map(([tid]) => tid));
    for (const [tid] of rankedExtras) {
      if (!keptExtras.has(tid)) matchedTemplateIdsByI18nUnion.delete(tid);
    }
  }

  // Stage 7/9 unified relevance scorer replaces the old binary hasStrict
  // gate ("any strict hit anywhere ⇒ drop every relaxed record, even the
  // original query's own relaxed-only results"). Every candidate — from
  // any path, strict or relaxed — is scored on the same explainable
  // scale; Direction 1's floor invariant (original_results preserved
  // when non-empty) is enforced by selectFinalCandidates, and Direction
  // 5's Template Family Saturation is enforced by applyFamilySaturation.
  // See lib/relevanceScorer.ts and 08_RELEVANCE_SCORER_DESIGN.md.
  // Intent-alignment re-rank: query bucket computed once; per-record delta
  // demotes cross-intent keyword matches (education/vocab/MBTI cards on a
  // design/commerce query). Flag-gated; a no-op (0) for education queries.
  const qIntentBucket = INTENT_RERANK_ENABLED ? queryIntentBucket(q) : "education";
  const scoredCandidates: ScoredCandidate[] = Array.from(inspirationById.values()).map((x) => ({
    id: x.rec.id,
    templateId: x.rec.template_id,
    isOriginal: originalIds.has(x.rec.id),
    breakdown: scoreRecord(
      x.fields,
      {
        pathHits: pathHitsById.get(x.rec.id) ?? 1,
        templateId: x.rec.template_id,
        isMultiTermQuery,
        hasProtectedPhraseQuery,
        isOriginal: originalIds.has(x.rec.id),
        intentAlignmentDelta: INTENT_RERANK_ENABLED
          ? intentAlignmentDelta(x.rec.template_id, x.rec.topics ?? [], x.rec.tags ?? [], qIntentBucket)
          : 0,
      },
      x.score,
    ),
  }));
  const familyAdjusted = applyFamilySaturation(scoredCandidates);
  const finalSelected = selectFinalCandidates(familyAdjusted, originalIds);
  const recById = new Map(Array.from(inspirationById.values()).map((x) => [x.rec.id, x.rec]));
  const artifactFit = makeExampleArtifactFit(query);
  // Strong own artifact evidence precedes tag-only neighboring tasks, while
  // retaining prior relevance ordering within each tier and all selected IDs.
  finalSelected.sort((a,b)=>artifactFit(recById.get(b.id)!,templateTitleCategoryBlob.get(b.templateId)??"")-artifactFit(recById.get(a.id)!,templateTitleCategoryBlob.get(a.templateId)??""));
  const enforceLearningArtifact = isLearningArtifactQuery(query);
  let inspirations = finalSelected
    .slice(0, TOTAL_CANDIDATE_POOL_CAP)
    .map((c) => recById.get(c.id))
    .filter((r): r is InspRecord => !!r)
    .filter(r => !enforceLearningArtifact || acceptsExampleSubject(r, templateTitleCategoryBlob.get(r.template_id) ?? '', hasSubjectConstraint));

  // Intent narrow (?within=<output-type-slug>): keep only inspirations
  // whose parent template OR own topics+tags carry the slug. Matches the
  // chip aggregator's underlying signal (the slug was counted on the
  // template's topics during topIntentChips) so the result set is exactly
  // what the user expected when they clicked the chip.
  if (effectiveWithin) {
    inspirations = inspirations.filter((r) => {
      const tplTopics = TEMPLATE_TOPICS.get(r.template_id) ?? [];
      if (tplTopics.includes(effectiveWithin)) return true;
      const own = [...(r.topics ?? []), ...(r.tags ?? [])];
      return own.includes(effectiveWithin);
    });
  }

  // High-level intent cluster filter (?intent=<cluster-slug>): keep only
  // inspirations whose mergedTopics (inspiration + parent template union)
  // intersect the cluster's mapped topic set. Preserves existing ranking order.
  if (intentSlug) {
    const clusterTopicSet = getIntentClusterTopicSet(intentSlug);
    inspirations = inspirations.filter((r) => {
      const { mergedTopics } = resolveTopics(r, TEMPLATE_TOPICS);
      return mergedTopics.some((t) => clusterTopicSet.has(t));
    });
  }
  const strictTemplateMatches = strictTemplateMatchesUnion;
  const matchedTemplateIdsByI18n = matchedTemplateIdsByI18nUnion;

  // Related queries: aggregate Tier-2/3 topics across matched templates,
  // sort by frequency, fall back to popular Tier-2 if nothing matched.
  const matchedTemplateIds = new Set(inspirations.map((r) => r.template_id));
  const topicCounts = new Map<string, number>();
  for (const tid of matchedTemplateIds) {
    for (const slug of TEMPLATE_TOPICS.get(tid) ?? []) {
      if (!TIER_2_3_SLUGS.has(slug)) continue;
      if (slug === query) continue; // don't suggest the query back to the user
      topicCounts.set(slug, (topicCounts.get(slug) ?? 0) + 1);
    }
  }

  let relatedTopics: SuggestionEntry[] = [...topicCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([slug]) => SUGGESTION_BY_SLUG.get(slug))
    .filter((s): s is SuggestionEntry => !!s);

  if (relatedTopics.length === 0) {
    relatedTopics = TIER2_SUGGESTIONS.filter((s) => s.slug !== query).slice(0, 8);
  }

  // Build the matched-templates rail (rendered under the example grid via
  // NanoTemplateDetailClient → NanoInspirationRow). Union of:
  //   - templates whose i18n blob matched the query
  //   - templates that own one of the matched inspirations
  // Same locale-aware feed cards used elsewhere on topic / template pages.
  const matchedTemplateIdsAll = new Set<string>([
    ...matchedTemplateIdsByI18n,
    ...matchedTemplateIds,
  ]);
  const contentLocale = resolveContentLocale(locale);
  const tNano = await getTranslations({ locale, namespace: "nano" });
  const translateNano = makeSafeTranslator(tNano);
  const allFeedCards = buildNanoFeedCards(nanoRegistry, contentLocale, {
    perTemplateMaxImages: 2,
    strictLocale: false,
    translate: translateNano,
  });
  // For each template card, prefer the inspiration(s) that actually matched
  // the query as the preview image — instead of buildNanoFeedCards default
  // of the first inspirations by rank order. Makes "what surfaced" visible
  // at a glance and lets the click prefill the form with the matched
  // inspiration's params via sample_parameters.
  const matchedInspsByTemplate = new Map<string, InspRecord[]>();
  for (const r of inspirations) {
    const existing = matchedInspsByTemplate.get(r.template_id);
    if (existing) existing.push(r);
    else matchedInspsByTemplate.set(r.template_id, [r]);
  }
  // Build the set of template IDs that survived the inspiration filter
  // (needed for the intent-cluster template-rail inclusion rule).
  const survivingInspTemplateIds = new Set(inspirations.map((r) => r.template_id));

  const expansionFits=makeSearchExpansionIntent(query);
  const galleryFits=makeSearchExpansionIntent(query, 'gallery');
  const templateCapability=new Map(nanoTemplates.map(t=>[t.id,Object.values(t.locales).map(l=>l.base_prompt).join(' ')]));
  const matchedTemplates = allFeedCards
    .filter((c) => matchedTemplateIdsAll.has(c.template_id))
    .filter(c => templateIdsFromOriginal.has(c.template_id)
      || survivingInspTemplateIds.has(c.template_id)
      || expansionFits([
      templateTitleCategoryBlob.get(c.template_id),templateCapability.get(c.template_id),
      ...(matchedInspsByTemplate.get(c.template_id)??[]).map(r=>JSON.stringify(r.params??{})),
    ].join(' '), templateTitleCategoryBlob.get(c.template_id)))
    .sort((a,b)=>Number(templateIdsFromOriginal.has(b.template_id))-Number(templateIdsFromOriginal.has(a.template_id)))
    .filter((c) => !requiresConcreteSubject || survivingInspTemplateIds.has(c.template_id))
    // within filter: keep only templates whose topics carry the within slug.
    .filter((c) => !effectiveWithin || (c.topics ?? []).includes(effectiveWithin))
    // intent filter: include when (a) template topics intersect cluster set OR
    // (b) the template owns at least one surviving inspiration result.
    .filter((c) => {
      if (!intentSlug) return true;
      const clusterTopicSet = getIntentClusterTopicSet(intentSlug);
      const directMatch = (c.topics ?? []).some((s) => clusterTopicSet.has(s));
      return directMatch || survivingInspTemplateIds.has(c.template_id);
    })
    .map((c) => {
      const matched = matchedInspsByTemplate.get(c.template_id);
      if (!matched || matched.length === 0) return c;
      const top = matched.slice(0, 2);
      return {
        ...c,
        image_urls: top.map((r) => r.asset.image_url),
        preview_image_urls: top.map((r) => r.asset.preview_image_url ?? r.asset.image_url),
        example_ids: top.map((r) => r.id),
        sample_parameters: (top[0]?.params as Record<string, unknown>) ?? c.sample_parameters,
      };
    });

  // Full-text gallery retrieval participates in the initial result pass.
  const reviewedGallery = curatedGallery.filter(p => matchesCuratedGallery(query, p));
  const reviewedIds = new Set(reviewedGallery.map(p => p.id));
  let galleryPrompts: NanoPromptBase[] = [
    ...reviewedGallery,
    ...searchGalleryIndex(GALLERY_SEARCH_INDEX, query).filter(p =>
      !reviewedIds.has(p.id) && matchesSubject(query, JSON.stringify(p))),
  ].slice(0, 24);
  // Reuse the existing LLM rewrites/decomposition; no separate paid call.
  // Keep exact matches first, then append expanded queries and known tags.
  const originalGalleryIds = new Set(galleryPrompts.map(prompt => prompt.id));
  const galleryById = new Map(galleryPrompts.map(prompt => [prompt.id, prompt]));
  const galleryQueries = [...new Set([query, ...deterministicPaths, ...galleryExpansionPaths])].slice(0, 24);
  for (const expanded of galleryQueries.slice(1)) {
    for (const prompt of searchGalleryIndex(GALLERY_SEARCH_INDEX, expanded, 12)) {
      if (matchesSubject(query, JSON.stringify(prompt)) && !galleryById.has(prompt.id)) galleryById.set(prompt.id, prompt);
    }
  }
  const galleryTagCandidates = [...new Set(galleryQueries.flatMap(path => {
    const normalized = path.toLowerCase().trim();
    return [normalized, normalized.replace(/\s+/g, '-')];
  }))].filter(tag => NANO_PROMPT_TAG_SET.has(tag)).slice(0, 3);
  const collectGallery = () => {
  // A broad output/style tag must not replace the requested subject.
  const expandedGallery = [...galleryById.values()];
  const subjectIds = gallerySubject
    ? new Set(searchGalleryIndex(createGallerySearchIndex(expandedGallery), gallerySubject, expandedGallery.length).map(p => p.id))
    : null;
  let result = expandedGallery.filter(p => (!subjectIds || reviewedIds.has(p.id) || subjectIds.has(p.id)) && (originalGalleryIds.has(p.id) || galleryFits([p.title,p.prompt].join(" ")))).slice(0, 24);

  // Apply the same user-selected scope to both result sources.
  if (effectiveWithin) result = result.filter(prompt => prompt.tags.includes(effectiveWithin));
  if (intentSlug) {
    const allowedTopics = getIntentClusterTopicSet(intentSlug);
    result = result.filter(prompt => prompt.tags.some(tag => allowedTopics.has(tag)));
  }

  return result;
  };
  galleryPrompts=collectGallery();

  // Intent chip aggregator: derive exploration chips from topic co-occurrence
  // across the Top 20 ranked inspiration results. Skipped when any active
  // filter is already applied — the active pill replaces the chip row.
  //
  // Pathway A (cluster chips): try ranking the 8 high-level clusters first.
  // Pathway B (topic chips): fall back to raw output-type chips when no
  // cluster reaches minCount.
  let intentChips: IntentChip[] = [];
  if (!intentSlug && !effectiveWithin) {
    const cooccurrence = calculateTopicCooccurrence(
      inspirations as Parameters<typeof calculateTopicCooccurrence>[0],
      TEMPLATE_TOPICS,
      20
    );
    const clusterChips = rankIntentClusters(cooccurrence, {
      topN: 5,
      minCount: 2,
      locale,
    });
    if (clusterChips.length > 0) {
      const overrideSlug = getBusinessOverride(normalizedQuery);
      intentChips = overrideSlug
        ? applyBusinessOverride(clusterChips, overrideSlug, locale)
        : clusterChips;
    } else {
      intentChips = topIntentChipsFromTopicCounts(cooccurrence, {
        topN: 5,
        minCount: 2,
      });
    }
  }

  // Compute the localized label for an active cluster intent pill.
  const activeIntentLabel = intentSlug
    ? getIntentClusterLabel(getIntentCluster(intentSlug)!, locale)
    : "";

  const element = (
    <SearchResultsClient
      query={query}
      locale={locale}
      enrichmentPending={options.phase === "initial" && !isBot && (needsRewrite || galleryTagCandidates.some(c => NANO_PROMPT_TAG_SET.has(c)))}
      requestedWithin={within}
      requestedIntent={intent}
      inspirations={inspirations}
      relatedTopics={relatedTopics}
      matchedTemplates={matchedTemplates}
      galleryPrompts={galleryPrompts}
      usedRewrites={usedRewrites}
      pathsUsed={usedPathsCount}
      intentChips={intentChips}
      withinSlug={effectiveWithin || undefined}
      intentSlug={intentSlug || undefined}
      activeIntentLabel={activeIntentLabel || undefined}
    />
  );
  if (options.phase !== "initial" && !isBot && galleryTagCandidates.length) {
    options.onPartial?.({...element.props, enrichmentPending:true});
    options.onProgress?.("gallery");
    const results = await Promise.allSettled(galleryTagCandidates.map(tag =>
      nanoPromptsService.getNanoPromptsByTag(tag, { limit: 36 })));
    for (const result of results) {
      if (result.status !== 'fulfilled') continue;
      for (const prompt of result.value) {
        if (!(prompt.tags ?? []).includes('revealing-female') &&
            matchesSubject(query, JSON.stringify(prompt)) && !galleryById.has(prompt.id)) {
          galleryById.set(prompt.id, prompt);
        }
      }
    }
  }
  return <SearchResultsClient {...element.props} galleryPrompts={collectGallery()} />;

}

const GALLERY_SEARCH_INDEX = createGallerySearchIndex(galleryCatalog);
