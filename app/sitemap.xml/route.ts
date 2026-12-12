import { CREATIVE_VIDEO_PAGES, CREATIVE_VIDEO_LOCALES, CREATIVE_VIDEO_INDEX_DATE } from '@/lib/creative-video-seo';
import { GENERATION_DESTINATIONS } from "@/lib/generation-destinations";
import { NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import nanoTemplates from "@/public/data/nano_templates.json";
import nanoMetadata from "@/lib/generated/nanobanana_prompts_metadata.json";
import { TOOL_REGISTRY } from "@/lib/tools-registry";
import { USE_CASES } from "@/lib/use-cases";
import { MBTI_TYPES } from "@/lib/mbti-meta";
import { toSlug } from "@/lib/nano_utils";
import {
  getTemplateImageMap,
  imageEntries,
  IMAGE_NAMESPACE,
} from "@/lib/sitemap_images";
import { isLocalizedTopic } from "@/lib/topicRegistry_pure";
import {
  SEO_RETITLED_LASTMOD,
  PAYLOAD_TRIM_LASTMOD,
  SEO_RETITLED_TEMPLATE_IDS,
  PER_TEMPLATE_RETITLE_LASTMOD,
} from "@/lib/seo_retitled_templates";

export const runtime = "nodejs";

const BASE_URL = "https://www.curify-ai.com";
const LOCALES = routing.locales;

// ── lastmod policy ───────────────────────────────────────────────────────────
// These are the primary at-scale recrawl signal. The Indexing API is capped at
// 200 URLs/day; lastmod covers all ~1,000 at once, so a stale value here
// suppresses recrawl far more broadly than any ping campaign can compensate for.
//
// Audited 2026-08-16 and every constant was months stale: 1,624 URLs advertised
// 2026-05-08 and 912 advertised 2026-03-01, while a 420-URL inspection sweep
// found only ~20% of the sitemap indexed — dominated by "Discovered, never
// crawled". We had materially changed these pages and then told Google they had
// not: the 2026-08-05 canonical-fold fix cut every page's HTML from 2.17MB to
// 480KB (the largest change the site has had), followed by blog titles, tool
// titles, topic i18n and FAQPage schema on 2026-08-12.
//
// Bump the relevant constant whenever a change alters what a crawler sees. Do
// NOT wire these to the build date — a sitemap whose lastmod moves on every
// deploy stops carrying information and Google learns to discount it.

// The 08-05 fold fix changed the rendered HTML of every template page; the
// 09-05 payload trim + section reorder changed it again on every one of them.
// 09-09: buildExampleImageAlt was tightened (params are split on commas and
// deduped per name, so a comma-joined list is no longer appended whole next to
// a subject that already contains it). Deliberately NOT bumped: measured
// against the real title field (locales[locale].title, which
// getImageViewsForTemplate reads — not the always-null top-level `title`), the
// alt text changes on **55 of 3,936** images. A group bump for 352 templates ×
// 10 locales on a 55-record change is the overstatement this file warns about
// two comments up.
const NANO_TEMPLATES_LASTMOD = PAYLOAD_TRIM_LASTMOD;

// Base for topic pages: the 08-05 fold fix, which is the last change that hit
// ALL of them. Pages that changed later take an override below — claiming a
// later date for the whole group would overstate freshness for 108 of 109
// topics, and an overstated lastmod is what teaches Google to discount the
// signal entirely.
// 09-05: the sibling card rail on every topic page stopped shipping 30
// templates' base_prompt + descriptions, so all 109 changed together. This is
// the "ALL of them" case the paragraph above reserves a group bump for.
// 09-10: topic pages now pass `imageContext` to ExampleImagesGrid, so every
// image alt gained a topical anchor ("Cristiano Ronaldo Portugal — Character
// IP" rather than the bare subject). Counted, not assumed: all 108 topic URLs
// in this sitemap have at least one image-bearing template and none is
// niche-style, so 108 of 108 changed — the "ALL of them" case again. This is
// the lever that matters for these pages: 94% of our image impressions sit at
// position 21-60, which is a relevance problem, not a discovery one.
const TOPICS_LASTMOD = "2026-09-10T00:00:00.000Z";

// Per-page overrides, keyed by topic slug. Only pages that genuinely changed.
const TOPIC_LASTMOD_OVERRIDES: Record<string, string> = {
  // 08-12: authored title / description / keywords across 10 locales.
  stickers: "2026-08-12T00:00:00.000Z",
};

// Genuinely-static routes (/about, /privacy, /agreement, /contact, /pricing…).
// Their last real change is the 08-05 fold fix; nothing since has altered them.
const STABLE_LASTMOD = "2026-08-05T00:00:00.000Z";

// Per-route overrides for the static set, same reasoning as
// TOPIC_LASTMOD_OVERRIDES: only the routes that genuinely changed. Bumping
// STABLE_LASTMOD itself would overstate freshness for the other eight.
const STATIC_LASTMOD_OVERRIDES: Record<string, string> = {
  // 09-09: /contact rendered "Contact Us | Curify Studio | Curify Studio" —
  // the metadata title carried the brand the layout template already appends.
  "/contact": "2026-09-09T00:00:00.000Z",
};

// Tool pages: 08-12 stripped a duplicated "| Curify" from 90 metadata titles,
// which changes the <title> a crawler sees on every one of them.
// 08-29 added /tools/impromptu-speech-practice and made tool emission respect
// a per-tool locale subset, which changes the URL set on this route.
// 09-05: the related-templates strip on every tool page lost the same payload.
// 09-09: the 08-12 pass above missed the keys that actually render. It stripped
// the literal "| Curify" from the `tools.<key>.meta.*` decoys, while the live
// `<namespace>.metadata.title` keys ended in "| Curify AI" and were left alone —
// so 9 tool pages still shipped double-branded ("… | Curify AI | Curify Studio",
// up to 95 chars) four weeks later. Stripped the brand from those 9 namespaces
// plus /contact across all 10 locales, and trimmed the 6 en titles still past
// the ~62-char SERP budget. Changes the <title> on every tool page again.
// 09-09 (same ship): six merch/POD tools gained a "Related reading" section —
// they had no TOOL_BLOG_CATEGORIES entry, which is why all four KD-campaign
// spokes measured referringUrls = 0. New rendered markup on those six pages.
const TOOLS_LASTMOD = "2026-10-07T00:00:00.000Z";
const TOOL_LASTMOD_OVERRIDES: Record<string, string> = Object.fromEntries(
  ["asl-video-translator", "real-estate-photo-editing", "wedding-photo-editing", "ai-fashion-model-generator", "packaging-mockup"]
    .map((slug) => [`/tools/${slug}`, "2026-10-12T00:00:00.000Z"]),
);

TOOL_LASTMOD_OVERRIDES["/tools/asl-video-translator"] = "2026-11-16T00:00:00.000Z";
TOOL_LASTMOD_OVERRIDES["/tools/wedding-photo-editing"] = "2026-10-21T00:00:00.000Z";
TOOL_LASTMOD_OVERRIDES["/tools/ai-wedding-photo-generator"] = "2026-10-25T00:00:00.000Z";
TOOL_LASTMOD_OVERRIDES["/tools/ai-pet-portrait-generator"] = "2026-10-25T00:00:00.000Z";
TOOL_LASTMOD_OVERRIDES["/tools/product-photo-retouching-service"] = "2026-11-17T00:00:00.000Z";
TOOL_LASTMOD_OVERRIDES["/tools/real-estate-photo-editing"] = "2026-10-15T00:00:00.000Z";

for (const slug of ["wedding-photo-editing", "ai-wedding-photo-generator", "ai-product-photo-generator", "ecommerce-photo", "product-video"]) {
  TOOL_LASTMOD_OVERRIDES[`/tools/${slug}`] = "2026-11-23T00:00:00.000Z";
}

// Use-case pages: 08-12 added the worked-case block and moved the demo cards
// into the tools grid — a visible change on all of them.
const USE_CASES_LASTMOD = "2026-08-12T00:00:00.000Z";

// Per-page override for use-case pages that are newer than the shared date
// above. A page published today must not claim an August lastmod — and bumping
// the shared constant instead would claim every OTHER use-case page changed
// today, which is the same lie in the other direction.
const USE_CASE_LASTMOD_OVERRIDES: Record<string, string> = {
  "for-photographers": "2026-11-23T00:00:00.000Z",
  "for-dtc-brands": "2026-10-15T00:00:00.000Z",
};

// Added 2026-07-05 — the 16 /personality/[type] (MBTI) pages were never emitted
// in the sitemap, leaving them invisible to Google's crawl (MBTI & Character
// cluster build M1, docs/mbti-character-cluster-build-2026-07-05.md).
// 0% of the 16 MBTI pages were indexed as of the 2026-08-16 sweep (all
// "Discovered, never crawled"). The 08-05 fold fix applies here too.
const PERSONALITY_LASTMOD = "2026-08-05T00:00:00.000Z";

// MBTI type pages hand-localize EN/zh/es only (lib/mbti-meta.ts pickLang);
// other locales render EN-fallback copy, so restrict sitemap emission to the
// localized 3 — same duplicate-canonical policy as nano-template routes.
// Expand when M3 adds ko/ru copy.
const PERSONALITY_LOCALES = ["en", "zh", "es"] as const;

const STATIC_ROUTES = [
  "",
  "/contact",
  "/pricing",
  "/about",
  "/tools",
  "/privacy",
  "/agreement",
  "/nano-banana-pro-prompts",
  "/inspiration-hub",
];

// NOTE (2026-08-12): /enterprise is intentionally NOT listed here. It is a
// relationship + outbound landing surface, not a search surface — every
// reader arrives from a conversation, a LinkedIn post or an email, and the
// CN half of that pipeline is entirely WeChat-sourced. It is bilingual
// (en + zh) with correct per-locale canonicals and is not noindexed, so a
// buyer searching the company name still finds it; we just don't ask Google
// to crawl or rank it. See docs/workstream-vertical-use-cases.md §2026-08-12.

/**
 * Latest of a set of ISO-8601 UTC timestamps. These are fixed-width, so they
 * sort lexicographically in chronological order and a plain sort is correct.
 *
 * Replaces a three-deep ternary whose middle branch was permanently dead:
 * it required SEO_RETITLED_LASTMOD (2026-05-05) > NANO_TEMPLATES_LASTMOD, which
 * has been false since the 08-05 bump. Taking the max expresses the intent the
 * surrounding comment already stated, and stays correct when either constant
 * moves — as NANO_TEMPLATES_LASTMOD just did.
 */
function latestLastmod(...xs: Array<string | undefined>): string {
  return xs.filter(Boolean).sort().pop() as string;
}

function getNanoTemplateRoutes(): Array<{
  route: string;
  locales: string[];
  lastmod: string;
  templateId: string;
}> {
  const raws = nanoTemplates as unknown as Array<{
    id: string;
    locales?: Record<string, unknown>;
  }>;

  // A template with no inspirations renders an empty page — buildNanoFeedCards
  // skips zero-image templates, so it is already absent from every card
  // surface on the site. Advertising it in the sitemap asks Google to spend
  // crawl on a page we do not link to and cannot fill. 2 of 352 today
  // (character-comparison, lifestyle-habit-infographic). The map is memoised
  // at module load and already used below for the <image:image> children.
  const withImages = getTemplateImageMap();

  return raws
    .filter((t) => t?.id && typeof t.id === "string" && !GENERATION_DESTINATIONS[t.id])
    .filter((t) => (withImages.get(t.id.trim())?.length ?? 0) > 0)
    .map((t) => {
      // Only emit URLs for locales the template actually has content
      // for (typically "en", sometimes "en"+"zh"). Including all 10
      // locales here told Google about duplicate URLs that all rendered
      // the same fallback content, triggering "Duplicate without
      // user-selected canonical" deindex reports.
      const tplLocales = t.locales ? Object.keys(t.locales) : [];
      const localized = tplLocales.filter((l) =>
        (LOCALES as readonly string[]).includes(l)
      );
      return {
        templateId: t.id.trim(),
        route: `/nano-template/${encodeURIComponent(toSlug(t.id.trim()))}`,
        locales: localized.length > 0 ? localized : ["en"],
        // Take the LATER of the two. The retitle date (2026-05-05) predates the
        // 08-05 fold fix, so using it verbatim would advertise the 41 retitled
        // templates as STALER than every other template — the opposite of the
        // intent, and it would exclude exactly the pages we most want recrawled.
        // A per-template retitle date is newer than both dates below, so it
        // takes precedence for the templates it covers.
        lastmod: latestLastmod(
          NANO_TEMPLATES_LASTMOD,
          PER_TEMPLATE_RETITLE_LASTMOD.get(t.id.trim()),
          SEO_RETITLED_TEMPLATE_IDS.has(t.id.trim()) ? SEO_RETITLED_LASTMOD : undefined
        ),
      };
    });
}

function getTagRoutes(): string[] {
  return nanoMetadata.metadata.tags.map(
    (t) => `/nano-banana-pro-prompts/tag/${encodeURIComponent(t.tag)}`
  );
}

// Tools carry an optional `locales` field (lib/tools-registry.ts). Most tools
// omit it and are authored in all ten, so they emit ten URLs as before. A tool
// that declares a subset — an English-only experiment, say — emits only those,
// because the unauthored locales render literal i18n key paths and would be
// nine thin near-duplicates competing with the one real page. Same policy the
// MBTI and nano tag routes already apply.
function getToolRoutes(): { route: string; locales: readonly string[] }[] {
  return TOOL_REGISTRY
    .filter((t) => t.status !== "coming_soon")
    .map((t) => ({
      route: `/tools/${encodeURIComponent(t.slug)}`,
      locales: t.locales ?? LOCALES,
    }));
}

function getUseCaseRoutes(): string[] {
  return USE_CASES.map((uc) => `/use-cases/${uc.slug}`);
}

function getPersonalityRoutes(): string[] {
  // 16 MBTI type pages. Canonical form is UPPERCASE (page.tsx builds its
  // canonical from type.toUpperCase()); MBTI_TYPES is already uppercase, so
  // emit as-is to match the on-page canonical and avoid a lower/upper dup pair.
  return MBTI_TYPES.map((t) => `/personality/${t}`);
}

function getTopicRoutes(): string[] {
  // Collect topics that appear directly on templates (parent-level topics)
  const templateLevelTopics = new Set<string>();
  for (const t of nanoTemplates as unknown as Array<{ topics?: string | string[] }>) {
    const raw = t.topics;
    const topics = Array.isArray(raw)
      ? raw
      : typeof raw === "string"
      ? raw.split(",").map((s) => s.trim())
      : [];
    for (const tp of topics) {
      if (tp) templateLevelTopics.add(tp.toLowerCase());
    }
  }
  // Filter to i18n-authored topics only — topics without i18n render
  // noindex,nofollow (see app/[locale]/(static)/topics/[slug]/page.tsx:62-68),
  // so emitting them in the sitemap wastes crawl budget. Pre-filter cuts
  // ~71 topics × 10 locales = 710 noindex'd sitemap entries.
  // See docs/wedge1-hygiene-findings-2026-06-26.md.
  return Array.from(templateLevelTopics)
    .filter((tp) => isLocalizedTopic(tp))
    .map((tp) => `/topics/${tp}`);
}

function generateHreflangLinks(
  route: string,
  availableLocales?: readonly string[]
) {
  const localesToUse =
    availableLocales && availableLocales.length > 0 ? availableLocales : LOCALES;

  const links = localesToUse
    .map((lng) => {
      const pathPrefix = lng === "en" ? "" : `/${lng}`;
      return `<xhtml:link rel="alternate" hreflang="${lng}" href="${BASE_URL}${pathPrefix}${route}" />`;
    })
    .join("");

  return (
    links +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${route}" />`
  );
}

function generateUrlEntry(
  locale: string,
  route: string,
  opts?: {
    lastmod?: string;
    changefreq?: string;
    priority?: string;
    availableLocales?: readonly string[];
    /** Repo-relative asset paths to advertise as <image:image> children. */
    images?: readonly string[];
  }
) {
  const pathPrefix = locale === "en" ? "" : `/${locale}`;
  const loc = `${BASE_URL}${pathPrefix}${route}`;

  const lastmod = opts?.lastmod ?? STABLE_LASTMOD;
  const changefreq = opts?.changefreq ?? "weekly";
  const priority =
    opts?.priority ?? (route === "" && locale === "en" ? "1.0" : "0.8");

  return `
    <url>
      <loc>${loc}</loc>
      <lastmod>${lastmod}</lastmod>
      <changefreq>${changefreq}</changefreq>
      <priority>${priority}</priority>
      ${generateHreflangLinks(route, opts?.availableLocales)}${imageEntries(opts?.images ?? [])}
    </url>
  `;
}

export async function GET() {
  const nanoTemplateRoutes = getNanoTemplateRoutes();
  const toolRoutes = getToolRoutes();
  const tagRoutes = getTagRoutes();
  const useCaseRoutes = getUseCaseRoutes();
  const topicRoutes = getTopicRoutes();
  const personalityRoutes = getPersonalityRoutes();

  let urls = "";

  urls += generateUrlEntry("en", "/resources/ai-photo-retouching-quality-checklist", {
    lastmod: "2026-11-17T00:00:00.000Z",
    changefreq: "monthly",
    priority: "0.7",
    availableLocales: ["en"],
  });

  urls += generateUrlEntry("en", "/resources/fashion-sketch-templates", {
    lastmod: "2026-12-11T00:00:00.000Z",
    changefreq: "monthly",
    priority: "0.7",
    availableLocales: ["en"],
  });

  // Only the two translated business pages belong in the sitemap.
  // Other locales render English and canonicalize to the English URL.
  ["en", "zh"].forEach((locale) => {
    urls += generateUrlEntry(locale, "/business", {
      lastmod: "2026-11-17T00:00:00.000Z",
      changefreq: "monthly",
      priority: "0.8",
      availableLocales: ["en", "zh"],
    });
  });

  // Dedicated video routes have authored EN/ZH pages outside TOOL_REGISTRY.
  Object.values(CREATIVE_VIDEO_PAGES).forEach(({ route }) => {
    CREATIVE_VIDEO_LOCALES.forEach(locale => {
      urls += generateUrlEntry(locale, route, {
        lastmod: CREATIVE_VIDEO_INDEX_DATE,
        changefreq: "monthly",
        priority: "0.8",
        availableLocales: CREATIVE_VIDEO_LOCALES,
      });
    });
  });

  // Only authored public MCP introductions; OAuth and per-user task pages stay noindex.
  ["en", "zh"].forEach(locale => {
    urls += generateUrlEntry(locale, "/tools/mcp", {
      lastmod: "2026-12-05T00:00:00.000Z",
      changefreq: "monthly", priority: "0.7", availableLocales: ["en", "zh"],
    });
  });

  ["en", "zh"].forEach(locale => {
    urls += generateUrlEntry(locale, "/tools/mcp/packaging", {
      lastmod: "2026-12-12T00:00:00.000Z", changefreq: "monthly", priority: "0.7",
      availableLocales: ["en", "zh"],
    });
  });

  // Static routes
  STATIC_ROUTES.forEach((route) => {
    LOCALES.forEach((locale) => {
      urls += generateUrlEntry(locale, route, {
        lastmod: STATIC_LASTMOD_OVERRIDES[route] ?? STABLE_LASTMOD,
        changefreq: route === "" ? "daily" : "weekly",
        priority: route === "" && locale === "en" ? "1.0" : "0.8",
      });
    });
  });

  // Topic pages
  topicRoutes.forEach((route) => {
    const slug = route.replace("/topics/", "");
    // Take the later of the two. The override exists to claim a NEWER date for
    // a page that changed after the group; using it unconditionally would now
    // understate `stickers` (08-12) against the 09-05 group change that hit it
    // too.
    const topicLastmod = latestLastmod(TOPICS_LASTMOD, TOPIC_LASTMOD_OVERRIDES[slug]);
    LOCALES.forEach((locale) => {
      urls += generateUrlEntry(locale, route, {
        lastmod: topicLastmod,
        changefreq: "weekly",
        priority: "0.8",
      });
    });
  });

  // Personality (MBTI type) pages — EN/zh/es only (hand-localized in
  // mbti-meta; other locales are EN-fallback duplicates). See M1 above.
  personalityRoutes.forEach((route) => {
    PERSONALITY_LOCALES.forEach((locale) => {
      urls += generateUrlEntry(locale, route, {
        lastmod: PERSONALITY_LASTMOD,
        changefreq: "weekly",
        priority: "0.7",
        availableLocales: PERSONALITY_LOCALES,
      });
    });
  });

  // Use case pages
  useCaseRoutes.forEach((route) => {
    LOCALES.forEach((locale) => {
      urls += generateUrlEntry(locale, route, {
        lastmod:
          USE_CASE_LASTMOD_OVERRIDES[route.replace("/use-cases/", "")] ??
          USE_CASES_LASTMOD,
        changefreq: "weekly",
        priority: "0.8",
      });
    });
  });

  // Tool routes
  toolRoutes.forEach(({ route, locales }) => {
    locales.forEach((locale) => {
      urls += generateUrlEntry(locale, route, {
        lastmod: TOOL_LASTMOD_OVERRIDES[route] ?? TOOLS_LASTMOD,
        changefreq: "weekly",
        priority: "0.8",
        // Only narrow the hreflang set when the tool actually declares one;
        // passing the full list here would be a no-op but reads as intent.
        availableLocales: locales === LOCALES ? undefined : locales,
      });
    });
  });

  // Tag pages — EN only. Non-EN tag pages render
  // <meta name="robots" content="noindex,follow"> + canonical pointing to
  // the EN URL (per the deliberate locale-collapse policy, since tag-page
  // content is identical across locales). Emitting them in the sitemap
  // told Google about 461 × 9 = 4,149 noindex'd URLs that diluted crawl
  // budget. See docs/wedge1-hygiene-findings-2026-06-26.md.
  tagRoutes.forEach((route) => {
    urls += generateUrlEntry("en", route, {
      // These render the same sibling-template rail as the template pages, so
      // the 09-05 payload trim changed them too.
      lastmod: PAYLOAD_TRIM_LASTMOD,
      changefreq: "weekly",
      priority: "0.7",
    });
  });

  // Nano template detail pages.
  // Each hub renders its template's inspiration gallery, so it is the correct
  // and only page we advertise those images on — see lib/sitemap_images.ts for
  // why the example sitemap deliberately stays out of this.
  const templateImages = getTemplateImageMap();
  nanoTemplateRoutes.forEach(
    ({ route, locales: availableLocales, lastmod, templateId }) => {
      const images = templateImages.get(templateId) ?? [];
      availableLocales.forEach((locale) => {
        urls += generateUrlEntry(locale, route, {
          lastmod,
          changefreq: "weekly",
          priority: "0.6",
          availableLocales,
          images,
        });
      });
    }
  );

  const xml = `
<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
  ${IMAGE_NAMESPACE}
>
${urls}
</urlset>`.trim();

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
