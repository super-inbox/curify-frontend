import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildHomeCardPayload } from "@/lib/home-card-payload";
import HomeClient from "./HomeClient";
import HomeDiscoveryStrip from "./HomeDiscoveryStrip";
import HomeDesignWorkflows from "./HomeDesignWorkflows";
import HomeNicheTopics from "./HomeNicheTopics";
// 1. Import your service and mapper
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { SITE_URL } from "@/lib/constants";
import { routing } from "@/i18n/routing";
import {
  buildNanoRegistry,
  type RawTemplate,
  type RawNanoImageRecord,
  type NanoInspirationCardType,
} from "@/lib/nano_utils";
import { buildNanoFeedCards } from "@/lib/nano_page_data";
import nanoTemplates from "@/public/data/nano_templates.json";
import nanoInspiration from "@/public/data/nano_inspiration.json";
// Top-25 most-copied gallery prompts (30d). Snapshotted offline via
// curify-studio/scripts/snapshot_top_remix_prompts.py. Inlined at build
// time → no per-render DB/API hit; refreshes when the snapshot is
// committed (run the script when refresh is wanted).
import topRemixSnapshot from "@/public/data/top_remix_prompts.json";
// Templates people actually GENERATED with (90d, >=2 distinct users, used in
// the last 60d), snapshotted by scripts/snapshot_recent_templates.cjs. Pinned
// to the front of the home grid so the first row reflects behaviour instead of
// the editorial rank_score. Re-run the script to refresh; an empty/stale file
// degrades to pure rank_score order, which is the previous behaviour.
import recentTemplatesSnapshot from "@/public/data/recent_templates.json";
import { POPULAR_PREFILL_QUERIES } from "@/lib/popularPrefillQueries";

// Nano cards on the home page are intentionally locale-agnostic for now —
// always built from the en content + en translations regardless of URL locale.
// Surrounding page chrome (hero copy, header) still respects URL locale via i18n.
async function buildHomeNanoCards(): Promise<NanoInspirationCardType[]> {
  try {
    const t = await getTranslations({ locale: "en", namespace: "nano" });
    const reg = buildNanoRegistry(
      nanoTemplates as unknown as RawTemplate[],
      nanoInspiration as unknown as RawNanoImageRecord[]
    );
    // Curated 80-card home feed (was ~345 → ~728KB inline payload). Prioritise
    // the strategic verticals (merch / edu / branding / packaging / e-commerce)
    // via round-robin so each is represented, ordered by rank_score, then fill
    // with global rank_score. Pass as ordered templateIds + limit so
    // buildNanoFeedCards emits at most 80 cards (skips template w/o images).
    const HOME_CARD_CAP = 80;
    const TARGET_TOPICS: Record<string, string[]> = {
      merch: ["merch", "merchandise", "merch-commerce", "stickers", "pod"],
      packaging: ["packaging", "cosmetic-packaging", "gift-packaging"],
      branding: ["branding", "brand", "design"],
      ecommerce: ["ecommerce", "e-commerce", "product", "product-lineup"],
      edu: ["learning", "kids-learning", "vocabulary", "flashcards", "education", "learning-materials", "early-childhood-learning"],
    };
    const allTpl = (nanoTemplates as unknown as Array<{ id: string; topics?: string[]; rank_score?: number }>);
    const score = (x: { rank_score?: number }) => x.rank_score ?? 1;
    const assigned = new Set<string>();
    const buckets: string[][] = [];
    for (const slugs of Object.values(TARGET_TOPICS)) {
      const set = new Set(slugs);
      const ids = allTpl
        .filter((tp) => !assigned.has(tp.id) && (tp.topics || []).some((t2) => set.has(t2)))
        .sort((a, b) => score(b) - score(a))
        .map((tp) => tp.id);
      ids.forEach((id) => assigned.add(id));
      buckets.push(ids);
    }
    const ordered: string[] = [];
    for (let i = 0; ordered.length < 120 && buckets.some((b) => b.length); i++) {
      for (const b of buckets) if (b[i]) ordered.push(b[i]);
    }
    // fillers: remaining templates by rank_score (keeps the feed full if a
    // vertical is thin or many curated templates lack example images)
    const filler = allTpl
      .filter((tp) => !assigned.has(tp.id))
      .sort((a, b) => score(b) - score(a))
      .map((tp) => tp.id);
    const candidateIds = [...ordered, ...filler].slice(0, 200);

    return buildNanoFeedCards(reg, "en", {
      perTemplateMaxImages: 2,
      strictLocale: true,
      templateIds: candidateIds,
      limit: HOME_CARD_CAP,
      translate: (key: string) => {
        try {
          return (t as any)(key) ?? "";
        } catch {
          return "";
        }
      },
    }) as NanoInspirationCardType[];
  } catch (err) {
    console.error("[nano] failed to build nano cards on server:", err);
    return [];
  }
}

// Example tile data for the home fused row. Each entry is one rendered
// inspiration (image + title) — the rail interleaves these with gallery
// prompts + search-query nudges + WC slot. Sorted by parent template
// rank_score, capped at 1 per template so the row showcases variety
// instead of being dominated by whichever template has the most
// examples. Cap at ~40 = the visible window of 5 cols × 8 rows.
//
// Shape type co-located with the tile component in HomeFusedRow.tsx so
// the client component can import it cleanly (and so the type lives next
// to the consumer that actually renders the data).
import type { HomeExampleTile } from "./HomeFusedRow";

const HOME_EXAMPLES_CAP = 40;

function buildHomeExamples(): HomeExampleTile[] {
  const templates = nanoTemplates as unknown as Array<{
    id: string;
    rank_score?: number;
    allow_generation?: boolean;
  }>;
  const inspirations = nanoInspiration as unknown as Array<{
    id: string;
    template_id: string;
    rank_score?: number;
    asset?: { image_url?: string; preview_image_url?: string };
    locales?: Record<string, { title?: string }>;
  }>;

  const tplById = new Map(templates.map((t) => [t.id, t]));

  // Group inspirations by parent template, then sort templates by
  // rank_score desc. Pick 1 inspiration per template (the highest-rank
  // within that template's bucket) until we hit HOME_EXAMPLES_CAP.
  const byTemplate = new Map<string, typeof inspirations>();
  for (const r of inspirations) {
    if (!r.template_id) continue;
    if (!r.asset?.preview_image_url && !r.asset?.image_url) continue;
    const arr = byTemplate.get(r.template_id);
    if (arr) arr.push(r);
    else byTemplate.set(r.template_id, [r]);
  }

  // Usage first, rank_score for the tail. `recent_templates.json` is already
  // ordered most-used first and already filtered — see the script for the
  // thresholds and for the IP denylist, which exists so that raw popularity
  // cannot promote a template that reproduces someone else's work.
  const pinnedOrder = new Map(
    (recentTemplatesSnapshot.templates ?? []).map((t, i) => [t.id, i])
  );
  const sortedTplIds = [...byTemplate.keys()].sort((a, b) => {
    const ap = pinnedOrder.get(a);
    const bp = pinnedOrder.get(b);
    if (ap !== undefined || bp !== undefined) {
      if (ap === undefined) return 1;
      if (bp === undefined) return -1;
      return ap - bp;
    }
    const ar = tplById.get(a)?.rank_score ?? 0;
    const br = tplById.get(b)?.rank_score ?? 0;
    return br - ar;
  });

  const out: HomeExampleTile[] = [];
  for (const tid of sortedTplIds) {
    if (out.length >= HOME_EXAMPLES_CAP) break;
    const bucket = byTemplate.get(tid)!;
    // Pick the highest-rank inspiration in this template's bucket.
    bucket.sort((a, b) => (b.rank_score ?? 0) - (a.rank_score ?? 0));
    const pick = bucket[0];
    const preview =
      pick.asset?.preview_image_url || pick.asset?.image_url || "";
    if (!preview) continue;
    const title =
      pick.locales?.en?.title ||
      pick.locales?.zh?.title ||
      Object.values(pick.locales ?? {})[0]?.title ||
      "";
    out.push({
      id: pick.id,
      templateId: pick.template_id,
      title,
      preview,
    });
  }
  return out;
}

// Prerender one static variant per locale -> served from edge cache instead of
// a per-request render (cuts Fast Origin Transfer). Cached until next deploy.
// The page's own generateMetadata below sets the correct per-locale canonical +
// hreflang from params, so SEO output is byte-identical to the dynamic version.
export const revalidate = false;
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home.metadata" });

  const baseUrl = SITE_URL;

  const canonicalUrl = getCanonicalUrl(locale); // home = no path

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: canonicalUrl,
      languages: getLanguagesMap(),
    },
    openGraph: {
      title: t("ogTitle"),
      description: t("ogDescription"),
      url: canonicalUrl,   // ← was using the wrong /en/ url here too
      siteName: "Curify",
      images: [
        {
          url: `${baseUrl}/og-cover.jpg`,
          width: 1200,
          height: 630,
          alt: "Curify – Turn Ideas Into Visual Thinking",
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t("ogTitle"),
      description: t("ogDescription"),
      images: [`${baseUrl}/og-cover.jpg`],
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Build nano cards on the server so the client bundle stays slim.
  // The legacy `cards` prop (inspiration API fetch with limit=50) was
  // destructured by HomeClient but never rendered after the WC widget
  // refactor — drop the fetch entirely to save the API roundtrip on
  // every home render.
  const nanoCards = await buildHomeNanoCards();
  // Per-template variety: pick top examples (one per template, sorted
  // by parent rank_score) so the fused row showcases individual
  // creations rather than template-grouped cards. Cap = 40 to match
  // the visible window (5 cols × 8 rows).
  const homeExamples = buildHomeExamples();

  // Pick 4 random queries from the prefill pool for the interleaved
  // search-nudge tiles on the fused home row. Server-evaluated so the
  // picks are stable across hydration; rotates with each ISR rebuild
  // (which fires on commit, including the weekly snapshot workflow).
  // Reduced from 7 → 4 (2026-06-21) — these are navigational nudges,
  // not content; the WC slot already pins a rotating search card at
  // top-right of row 1, so the interleaved tiles are supplementary.
  const searchQueries = (() => {
    const a = [...POPULAR_PREFILL_QUERIES];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, 4);
  })();

  return (
    <>
     <script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    // Organization, NOT SoftwareApplication. Google validates Software App as a
    // rich-result candidate and requires `aggregateRating` alongside `offers` —
    // we had the offer and no ratings, so GSC filed the homepage as an invalid
    // item. We cannot fix that honestly: there is no real review corpus, and
    // fabricating aggregateRating is a manual-action offence. Same bind as the
    // `merch` vertical's Product typing (see lib/vertical_schema.ts).
    //
    // Organization is the better entity here anyway. "curify" is a CONTESTED
    // brand term — curifyapp.gr, curify.us, curifylabs.com, curify.health and
    // two healthcare apps all rank for it, and we sit #2 on our own name. An
    // Organization node with a logo is the standard way to tell Google which
    // "Curify" this is. It has no required properties, so it validates.
    //
    // `sameAs` is deliberately absent: it is the property that does the real
    // disambiguation work, but it must list VERIFIED brand profiles. The repo
    // only contains share-intent URLs and personal LinkedIn pages, and guessing
    // profile URLs would assert something we have not checked. Add it when the
    // real handles are known.
    __html: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "Curify",
      "alternateName": "Curify AI",
      "url": "https://www.curify-ai.com",
      "logo": "https://www.curify-ai.com/curify_logo_1024.png",
      "description":
        "Curify is an AI-powered visual thinking platform that transforms trends, ideas, and knowledge into structured, shareable visual content including inspiration cards, infographics, and localized media.",
    })
  }}
/>
      <HomeClient
        locale={locale}
        {...buildHomeCardPayload(nanoCards, topRemixSnapshot.prompts)}
        homeExamples={homeExamples}
        searchQueries={searchQueries}
        discoveryStrip={<HomeDiscoveryStrip locale={locale} />}
        designWorkflows={<HomeDesignWorkflows locale={locale} />}
        nicheTopics={<HomeNicheTopics locale={locale} />}
      />
    </>
  );
}
