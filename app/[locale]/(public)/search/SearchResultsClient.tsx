"use client";


import {submitSearch,landSearch,searchEvent,rememberResult} from "@/lib/journey";
import {useRef} from "react";
import {consumeSearchResults} from "@/lib/searchResultsStream";
import { toTemplateStripCard } from "@/lib/nano_pure";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import PromptCard from "@/app/[locale]/(static)/nano-banana-pro-prompts/PromptCard";
import ExampleImagesGrid from "@/app/[locale]/(static)/nano-template/[slug]/ExampleImagesGrid";
import NanoTemplateDetailClient from "@/app/[locale]/(static)/nano-template/[slug]/NanoTemplateDetailClient";
import GenerableTemplatesSection from "./GenerableTemplatesSection";
import TopicStrip, { type TopicStripItem } from "@/app/[locale]/_components/TopicStrip";
import { resolveTopicPath } from "@/lib/topic_path_overrides";
import type { NanoInspirationCardType } from "@/lib/nano_pure";
import type { SuggestionEntry } from "@/lib/searchIndex";
import type { NanoPromptBase } from "@/types/nanoPrompts";
import type { IntentChip } from "@/lib/intent_clusters";
import { useTracking } from "@/services/useTracking";

type InspRecord = {
  id: string;
  template_id: string;
  asset: {
    preview_image_url: string;
    image_url: string;
    video_url?: string;
  };
  params?: Record<string, unknown>;
  topics?: string[];
  tags?: string[];
  locales?: Record<string, { title?: string; category?: string }>;
};

export type SearchResultsProps = {
  query: string;
  locale: string;
  initialPending?: boolean;
  enrichmentPending?: boolean;
  expansionFailed?: boolean;
  requestedWithin?: string;
  requestedIntent?: string;
  inspirations: InspRecord[];
  relatedTopics: SuggestionEntry[];
  matchedTemplates: NanoInspirationCardType[];
  galleryPrompts: NanoPromptBase[];
  /** LLM-rewritten queries used to expand the result set when the
   *  original returned <3 results. Empty when the original was rich
   *  enough or when the rewriter was unavailable. Surfaced to the
   *  user via a "Showing results for: …" hint above the grid. */
  usedRewrites?: string[];
  /** Number of retrieval paths actually unioned by the server (1 = just
   *  the original query; >1 = multi-query expansion fired). Drives the
   *  `|paths=N` admin tracking suffix so SQL can split "thin after 8
   *  paths tried" from "thin after rewrite only" without a second event. */
  pathsUsed?: number;
  /** Top output-type slugs derived from matched templates' topics —
   *  Pinterest-style "Explore further" chip row above the example
   *  grid. Empty when no chip clears the minCount threshold. */
  intentChips?: IntentChip[];
  /** When set, results are already narrowed to this output-type slug
   *  (user clicked a chip). Renders a removable header pill. */
  withinSlug?: string;
  /** When set, results are narrowed to this intent-cluster slug. */
  intentSlug?: string;
  /** Pre-localized label for the active intentSlug (server-computed). */
  activeIntentLabel?: string;
};

// Fresh-marker key for the chip-narrow beacon handshake. The "Explore
// further" chip stamps {slug, ts} here on click; the results-page effect
// consumes it so only genuine human narrows emit a within= search event —
// crawlers following the chip <Link>s never run the onClick, so they stay
// out of the search-query analytics (see search-query CTR bot-pollution
// finding 2026-07-09).
const WITHIN_INTENT_KEY = "curify:within-intent";

// Compute the href for a SuggestionEntry chip — honors `href` overrides
// for non-topic destinations and routes `searchFallback` entries (nano-tag
// suggestions) through /search?q= so they re-render this same page.
function chipHref(s: SuggestionEntry, locale: string): string {
  if (s.href) return `/${locale}${s.href}`;
  if (s.searchFallback) {
    const q = s.aliases?.[0] ?? s.slug;
    return `/${locale}/search?q=${encodeURIComponent(q)}`;
  }
  return `/${locale}/topics/${s.slug}`;
}

// Bare (locale-prefix-free) variant of chipHref. TopicStrip prepends
// /<locale> itself via getCanonicalPath, so we pass the raw path.
// Honors TOPIC_PATH_OVERRIDES so slugs with stronger use-case landings
// (e.g. design → /use-cases/for-designers) route there everywhere
// the strip is mounted.
function chipBarePath(s: SuggestionEntry): string {
  if (s.href) return s.href;
  if (s.searchFallback) {
    const q = s.aliases?.[0] ?? s.slug;
    return `/search?q=${encodeURIComponent(q)}`;
  }
  return resolveTopicPath(s.slug);
}

function SearchResultsView({
  query,
  locale,
  inspirations,
  relatedTopics,
  matchedTemplates,
  galleryPrompts,
  usedRewrites = [],
  pathsUsed = 1,
  intentChips = [],
  withinSlug,
  initialPending = false,
  enrichmentPending = false,
  expansionFailed = false,
}: SearchResultsProps) {
  const [input, setInput] = useState(query);
  const router = useRouter();
  const t = useTranslations("topics");
  const progressText=useTranslations("searchGeneration");
  const localize = useCallback(
    (slug: string) => (t.has(`${slug}.displayName`) ? t(`${slug}.displayName`) : undefined),
    [t]
  );
  const renderLabel = useCallback(
    (slug: string, fallback: string) => localize(slug) ?? fallback,
    [localize]
  );

  // Adapter — SuggestionEntry[] → TopicStripItem[] for the Canva-style
  // related-topics strips (empty-state + bottom soft-footer).
  const relatedTopicStripItems: TopicStripItem[] = useMemo(
    () =>
      relatedTopics.map((s) => ({
        slug: s.slug,
        path: chipBarePath(s),
        label: renderLabel(s.slug, s.label),
      })),
    [relatedTopics, renderLabel]
  );

  // Cap at 3 examples per template_id — keeps results diverse without
  // crowding the grid with near-duplicate variants of the same template.
  // Then map to the shape ExampleImagesGrid expects.
  const gridItems = useMemo(() => {
    const counts = new Map<string, number>();
    return inspirations
      .filter((r) => {
        const n = counts.get(r.template_id) ?? 0;
        if (n >= 3) return false;
        counts.set(r.template_id, n + 1);
        return true;
      })
      .map((r) => {
        // Caption fallback chain: prefer locales.[locale].title (i18n);
        // then EN/ZH title; then locales.category; then the first
        // non-empty param value (humanized); finally, strip the
        // template_id prefix from the id and title-case the suffix.
        // Keeps the search grid readable for records where authored
        // i18n is sparse without showing raw slugs.
        const titleForCaption = (() => {
          const direct =
            r.locales?.[locale]?.title ||
            r.locales?.en?.title ||
            r.locales?.zh?.title;
          if (direct) return direct;
          const cat =
            r.locales?.[locale]?.category || r.locales?.en?.category;
          if (cat) return cat;
          const firstParam = Object.values(r.params ?? {}).find(
            (v) => v != null && String(v).trim().length > 0
          );
          if (firstParam) return String(firstParam);
          const idTail = r.id
            .replace(r.template_id, "")
            .replace(/^-/, "")
            .replace(/-/g, " ")
            .trim();
          return idTail;
        })();
        return {
          id: r.id,
          title: titleForCaption,
          preview: r.asset.preview_image_url,
          templateId: r.template_id,
          params: Object.fromEntries(
            Object.entries(r.params ?? {}).map(([k, v]) => [k, String(v ?? "")])
          ) as Record<string, string>,
          videoUrl: r.asset.video_url,
        };
      });
  }, [inspirations, locale]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    submitSearch(q,"mobile");
    router.push(`/${locale}/search?q=${encodeURIComponent(q.toLowerCase())}`);
  };

  const totalResults =
    gridItems.length + matchedTemplates.length + galleryPrompts.length;
  const hasResults = totalResults > 0;
  const landed = useRef("");
  const reported = useRef(false);
  useEffect(() => {
    const key = JSON.stringify([query,withinSlug,locale]);
    if (landed.current !== key) {
      landed.current = key;
      reported.current = false;
      landSearch(query);
    }
    if (!reported.current && !initialPending && !enrichmentPending) {
      reported.current = true;
      if (expansionFailed) searchEvent("search_failed",{kind:"expansion"},"regular");
      for(const [kind,count] of [["templates",matchedTemplates.length],["examples",gridItems.length],["gallery",galleryPrompts.length]] as const)
        searchEvent("search_results_ready",{kind,count},"regular");
    }
  }, [query,withinSlug,locale,initialPending,enrichmentPending,expansionFailed,matchedTemplates.length,gridItems.length,galleryPrompts.length]);
  // Threshold below which a query is "thin" enough to flag for an alias
  // top-up or content review. 5 catches queries that returned 1-4 items —
  // even a 3-4-result page is often subjectively thin (no diversity,
  // single template family). Raised from 3 → 5 on 2026-06-26 to surface
  // borderline-thin queries in admin's failing-query backlog. Matches
  // the server-side LOW_RESULT_THRESHOLD in search/page.tsx. See
  // docs/search-quality.md (item 2, low-result query logging).
  const LOW_RESULT_THRESHOLD = 5;

  const { track } = useTracking();
  useEffect(() => {
    const q = query.trim();
    if (!q || initialPending || enrichmentPending || expansionFailed) return;
    // Crawler-pollution guard (2026-07-09): chip-narrow (?within=) result
    // pages are crawlable — bots follow the "Explore further" chip <Link>s
    // and this effect would otherwise fire a phantom SEARCH/noresult on
    // every crawl (~88% of logged search events were exactly this). Only
    // emit the within= beacon when THIS page load came from a genuine chip
    // click: the chip's onClick stamps a fresh sessionStorage marker that we
    // consume here. Direct nav / crawl / refresh / prefetch → no fresh
    // marker → stay silent. Raw (non-within) searches are unaffected.
    if (withinSlug) {
      let humanNarrow = false;
      try {
        const raw = sessionStorage.getItem(WITHIN_INTENT_KEY);
        if (raw) {
          const { slug, ts } = JSON.parse(raw) as { slug: string; ts: number };
          humanNarrow = slug === withinSlug && Date.now() - ts < 15000;
          sessionStorage.removeItem(WITHIN_INTENT_KEY); // consume once
        }
      } catch {
        // sessionStorage unavailable — treat as non-human, stay silent.
      }
      if (!humanNarrow) return;
    }
    // Only emit quality markers after enrichment finishes successfully, so
    // totalResults already reflects the post-rewrite count. We fire the
    // no-result / low-result events only when the rewrite either was not
    // applied or did not recover the query — the admin's failing-query
    // backlog stays focused on "tried everything and still empty."
    // When the rewrite DID run (usedRewrites.length > 0), append a
    // "|rw=1" marker so admin can split "thin after LLM rescue attempt"
    // from "thin without rescue attempt" without a second event. Same
    // pattern for ?within=<slug> intent narrowing — admin can split the
    // chip-narrowed result events from raw-search events without forking
    // the action_type enum.
    const rwSuffix = usedRewrites.length > 0 ? "|rw=1" : "";
    const withinSuffix = withinSlug ? `|within=${withinSlug}` : "";
    // P0.2 paths suffix — only emit when multi-query expansion fired
    // (pathsUsed > 1). Lets admin SQL split "thin after N paths tried"
    // from "thin after no expansion attempt" without a separate event.
    const pathsSuffix = pathsUsed > 1 ? `|paths=${pathsUsed}` : "";
    if (totalResults === 0) {
      track({
        contentId: q + withinSuffix + rwSuffix + pathsSuffix,
        contentType: "topic_capsule",
        actionType: "search_noresult",
      });
    } else if (totalResults < LOW_RESULT_THRESHOLD) {
      // Encode the count in contentId so admin can rank queries by how
      // close they are to the threshold without joining against another
      // table. Format: "<query>[|within=<slug>]|n=<count>[|rw=1][|paths=N]".
      track({
        contentId: `${q}${withinSuffix}|n=${totalResults}${rwSuffix}${pathsSuffix}`,
        contentType: "topic_capsule",
        actionType: "search_lowresult",
      });
    } else if (withinSlug) {
      // Chip-narrowed search with healthy results — fire SEARCH so admin
      // sees volume per (query, within) pair. Raw searches with healthy
      // results don't fire a SEARCH event today (the URL change is the
      // implicit signal). Chip-narrow is an explicit user action and the
      // operator wants per-chip volume, so we fire it for this case.
      track({
        contentId: `${q}${withinSuffix}${rwSuffix}${pathsSuffix}`,
        contentType: "topic_capsule",
        actionType: "search",
      });
    }
  }, [query, totalResults, usedRewrites.length, withinSlug, pathsUsed, track, initialPending, enrichmentPending, expansionFailed]);

  return (
    <div className="mx-auto max-w-[1680px] px-4 pt-3 pb-8 sm:px-6 lg:px-8" onClickCapture={e=>{
        const a=(e.target as Element).closest("a");
        if(!a || a.origin!==location.origin || !/\/(nano-template|nano-banana-pro-prompts)\//.test(a.pathname)) return;
        rememberResult(a.pathname);
        const links=Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href*="/nano-template/"],a[href*="/nano-banana-pro-prompts/"]'));
        const rank=Array.from(new Set(links.map(link=>link.pathname))).indexOf(a.pathname)+1;
        searchEvent("search_result_opened",{rank:rank||undefined,result_id:a.pathname.split("/").pop(),kind:a.pathname.includes("nano-template")?"template":"gallery"},"regular");
      }}>
      {/* Mobile-only search input — desktop uses SiteTopBar's SearchBar */}
      <form onSubmit={handleSearch} className="lg:hidden mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 bg-white py-3 pl-10 pr-4 text-sm text-neutral-800 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Search
        </button>
      </form>

      {/* LLM-rewrite hint — surfaced only when the original query was
          thin and the rewriter contributed at least one alternate
          phrasing. Shows the rewrites in dim text so the reader knows
          we expanded the search instead of "showing different stuff". */}
      {usedRewrites.length > 0 && hasResults && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          <span className="font-semibold">Few results for &ldquo;{query}&rdquo;.</span>{" "}
          Also showing results for:{" "}
          <span className="font-mono text-amber-800">
            {usedRewrites.join(", ")}
          </span>
        </div>
      )}

      {!hasResults && <p className="mb-3 text-sm text-neutral-500">
        {initialPending
          ? progressText("loadingExamples")
          : expansionFailed ? progressText("examplesUnavailable")
          : enrichmentPending ? (locale.startsWith("zh") ? `正在为“${query}”补充匹配结果…` : `Finding more matches for "${query}"…`) : `No results for "${query}"`}
      </p>}

      {hasResults && (
        <>
          {/* Intent chip row — Pinterest-style "Explore further" derived
              from the output-type tags on matched templates. Sits ABOVE
              the example grid so users can narrow by creation intent
              (flashcards / posters / stickers / …) before scrolling
              through individual examples. Click → /topics/<slug>?from_search
              (server-side redirect attribution stays consistent with the
              bare-country redirect bucket tracked since 2026-06-16). */}
          {/* Active intent-narrow pill — appears when ?within=<slug> is
              set (chip aggregator destination). Removable × restores the
              raw query. Mutually exclusive with the chip row below: once
              narrowed, the user is one level deep already, the further
              chips would be redundant. */}
          {withinSlug && (
            <section className="mb-5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-neutral-600">Narrowed to:</span>
              <Link
                href={`/${locale}/search?q=${encodeURIComponent(query)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-purple-700"
                aria-label={`Remove ${renderLabel(withinSlug, withinSlug)} filter`}
              >
                <span>{renderLabel(withinSlug, withinSlug.replace(/-/g, " "))}</span>
                <span aria-hidden="true">×</span>
              </Link>
            </section>
          )}

          {intentChips.length > 0 && (
            <section className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-neutral-700">
                Explore further:
              </span>
              {intentChips.map(({ slug, count }) => (
                <Link
                  key={slug}
                  href={`/${locale}/search?q=${encodeURIComponent(query)}&within=${slug}`}
                  onClick={() => {
                    submitSearch(query,"refinement");
                    // Authorize the destination page's within= beacon: a
                    // genuine human chip click stamps this fresh marker,
                    // which the results-page effect consumes. Crawlers that
                    // follow the <Link> never run this handler, so their
                    // page load stays out of search analytics.
                    try {
                      sessionStorage.setItem(
                        WITHIN_INTENT_KEY,
                        JSON.stringify({ slug, ts: Date.now() })
                      );
                    } catch {
                      // sessionStorage unavailable — beacon just stays silent.
                    }
                    track({
                      contentId: `intent-chip:${slug}:${query}`,
                      contentType: "topic_capsule",
                      actionType: "click",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-sm text-purple-900 transition-colors hover:border-purple-400 hover:bg-purple-100"
                >
                  <span className="font-semibold">
                    {renderLabel(slug, slug.replace(/-/g, " "))}
                  </span>
                  <span className="text-xs text-purple-600">{count}</span>
                </Link>
              ))}
            </section>
          )}

        </>
      )}

      <GenerableTemplatesSection key={query + locale} query={query} locale={locale} />

      {initialPending && <section aria-busy="true" aria-label="Examples" className="mb-10"><p role="status" className="text-sm text-neutral-500">{progressText("loadingExamples")}</p><div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5" aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i} className="h-64 animate-pulse motion-reduce:animate-none rounded-2xl bg-neutral-100"/>)}</div></section>}
      {hasResults && (
        <>
          {/* Examples grid: same UI used on /topics, /nano-template
              detail, /inspiration-hub. Tracking, share, remix all carry over
              for free. */}
          {gridItems.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-3 text-lg font-bold text-neutral-900">
                Examples
              </h2>
              <ExampleImagesGrid
                items={gridItems}
                locale={locale}
                maxRows={3}
                showCaption
                desktopOpensExample
              />
            </section>
          )}




          {/* Templates rail (middle): renders the matched template cards
              with the same component the topic page uses. */}
          {matchedTemplates.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-3 text-lg font-bold text-neutral-900">
                Templates
              </h2>
              <NanoTemplateDetailClient
                locale={locale}
                otherNanoCards={matchedTemplates.map(toTemplateStripCard)}
                showReproduce={false}
                showOtherTemplates={true}
                showOtherTemplateTitle={false}
              />
            </section>
          )}

          {galleryPrompts.length > 0 && (
            <section className="mt-10" aria-label="Gallery prompts">
              <h2 className="mb-3 text-lg font-bold text-neutral-900">Gallery prompts</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {galleryPrompts.map(prompt => <PromptCard key={prompt.id} prompt={prompt} />)}
              </div>
            </section>
          )}
        </>
      )}



      {/* Related-query strip — moved to the bottom so the page leads
          with actual results / the rewrite hint, and the "what else
          could I look at" fork sits as a soft footer for users who
          scrolled past everything without converting. */}
      {relatedTopics.length > 0 && (
        <div className="mt-6 border-t border-neutral-200 pt-4">
          <TopicStrip
            items={relatedTopicStripItems}
            locale={locale}
            heading="Browse"
            trackPrefix="search-bottom-strip"
            singleRow
          />
        </div>
      )}
    </div>
  );
}

/** Initial retrieval and enrichment update one mounted view; Agentic Search
 * starts with the shell and never remounts when Examples arrive. */
export default function SearchResultsClient(initial: SearchResultsProps) {
  const key=JSON.stringify([initial.query,initial.locale,initial.requestedWithin,initial.requestedIntent]);
  const [settled,setSettled]=useState<{key:string;props?:SearchResultsProps;initialPending:boolean;expanding:boolean;failed?:boolean;stage?:'expanding'|'gallery'}|null>(null);
  const progressText=useTranslations("searchGeneration");
  useEffect(()=>{
    if(!initial.initialPending&&!initial.enrichmentPending)return;
    const controller=new AbortController();let active=true;
    const fetchPhase=async(phase:'initial'|'expanded')=>{
      const response=await fetch('/api/search-results',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20_000)]),body:JSON.stringify({query:initial.query,locale:initial.locale,within:initial.requestedWithin,intent:initial.requestedIntent,phase})});
      if(!response.ok)throw Error('search_results_unavailable');const props=await response.json() as SearchResultsProps;
      if(props.query!==initial.query||props.locale!==initial.locale)throw Error('stale_search_response');return props;
    };
    void(async()=>{
      let props=initial;
      try{
        if(initial.initialPending){props=await fetchPhase('initial');if(!active)return;setSettled({key,props,initialPending:false,expanding:!!props.enrichmentPending});}
        if(props.enrichmentPending){
          const response=await fetch('/api/search-results',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(45_000)]),body:JSON.stringify({query:initial.query,locale:initial.locale,within:initial.requestedWithin,intent:initial.requestedIntent,phase:'expanded'})});
          await consumeSearchResults(response,event=>{
            if(!active)return;
            if(event.type==='progress')setSettled({key,props,initialPending:false,expanding:true,stage:event.stage});
            if(event.type==='results'){
              if(event.props.query!==initial.query||event.props.locale!==initial.locale)throw Error('stale_search_response');
              props=event.props;setSettled(current=>({key,props,initialPending:false,expanding:true,stage:current?.stage}));
            }
          });
          if(!active)return;
        }
        setSettled({key,props,initialPending:false,expanding:false});
      }catch{if(active)setSettled({key,props:props===initial&&initial.initialPending?undefined:props,initialPending:false,expanding:false,failed:true});}
    })();
    return()=>{active=false;controller.abort();};
  },[key,initial.initialPending,initial.enrichmentPending,initial.query,initial.locale,initial.requestedWithin,initial.requestedIntent]);
  const state=settled?.key===key?settled:null;
  const loading=state?state.initialPending:!!initial.initialPending;
  const expanding=state?state.expanding:!!initial.enrichmentPending;
  return <div data-examples-state={loading?"loading":expanding?"expanding":state?.failed?"failed":"settled"}>
    {expanding&&<p role="status" className="mx-auto max-w-[1680px] px-6 pt-4 text-sm text-neutral-500">{initial.locale.startsWith('zh') ? (state?.stage==='gallery'?'站内检索完成 → 搜索词扩展完成 → 正在补充 Gallery':'站内检索完成 → 正在扩展相关搜索，补充更多案例') : (state?.stage==='gallery'?'Local search complete → Search expanded → Adding Gallery results':'Local search complete → Expanding related searches for more examples')}</p>}
    {state?.failed&&<p role="status" className="mx-auto max-w-[1680px] px-6 pt-4 text-sm text-neutral-500">{progressText("examplesUnavailable")}</p>}
    <SearchResultsView key={key} {...(state?.props??initial)} initialPending={loading} enrichmentPending={expanding} expansionFailed={state?.failed}/>
  </div>;
}
