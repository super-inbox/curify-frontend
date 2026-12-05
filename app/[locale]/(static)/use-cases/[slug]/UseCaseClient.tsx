"use client";

import { WeddingRetouchEvidence } from "@/app/[locale]/_components/WeddingEvidence";
import { useCallback, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, ArrowRight } from "lucide-react";
import { Link as IntlLink } from "@/i18n/navigation";
import ExampleImagesGrid from "@/app/[locale]/(static)/nano-template/[slug]/ExampleImagesGrid";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import CdnVideo from "@/app/[locale]/_components/CdnVideo";
import { useRequireAuth } from "@/services/useRequireAuth";
import { templatePacksService } from "@/services/templatePacks";
import { useTracking, useVideoTracking } from "@/services/useTracking";
import ShareButton from "@/app/[locale]/_components/ShareButton";
import InlineContactCapture from "@/app/[locale]/_components/InlineContactCapture";
import ToolsGrid from "@/app/[locale]/_components/ToolsGrid";
import UseCaseChipsRow from "@/app/[locale]/_components/UseCaseChipsRow";
import RelatedBlogsByCategory from "@/app/[locale]/_components/RelatedBlogsByCategory";
import type { ToolDef } from "@/lib/tools-registry";
import { USE_CASES, PERSONA_BLOG_CATEGORIES, PERSONA_PINNED_BLOGS, getUseCaseBySlug } from "@/lib/use-cases";
import useCaseTranscripts from "@/lib/use_case_transcripts.json";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";

type LearningMaterial = {
  templateId: string;
  title: string;
  description: string;
  /** Cover preview, resolved server-side from the first inspiration
   *  record under the template. May be a relative path to /images/...
   *  or an absolute CDN URL — CdnImage handles both. */
  coverImage?: string;
};

const BULLET_KEYS = ["bullet0", "bullet1", "bullet2", "bullet3", "bullet4", "bullet5", "bullet6"] as const;

// Worked-case block (docs/asset-authority-distribution-inventory.md §8).
// Case studies are the one asset class that is genuinely unique per page —
// template and persona pages are otherwise near-identical to Googlebot, which
// is what folded 2 of 5 use-case pages into the homepage canonical. The VIDEO is
// evidence; this PROSE is the indexable, citable part, so it renders as real
// text rather than a caption.
//
// Entirely opt-in: every key is gated on t.has(), so a persona without a
// `case.*` block renders exactly as before. Add a case by authoring the keys —
// no component change needed.
//
// The step-by-step body is NOT authored here. It is the SAME ladder the topic
// page renders (lib/topic_workflows.ts → TopicWorkflow), passed in as the
// `workflow` slot from the server page. Re-authoring the steps in i18n would
// duplicate copy that already exists, drift from the shipped templates the
// ladder links to, and repeat the mistake this page was just deduped for.

// Use cases that have an explainer video pair under /public/video/.
// File naming convention: `use-case-{key}-{en|cn}.mp4`. Extend this map
// when a new pair is uploaded; pages without an entry simply skip the
// video column and the hero text takes the full row width.
const USE_CASE_VIDEO_KEY: Record<string, string> = {
  "for-designers":        "design",
  "for-parents":          "parents",
  "for-creators":         "creators",
  "for-dtc-brands":       "dtc",
  "for-publishers":       "learning-packs",
  "for-programmatic-seo": "seo",
  "for-marketers":        "marketer",
  "for-merch-operators":  "merch",
};

// Aspect ratio per video pair. Most use-case explainers are vertical 9:16
// (phone-shot / Reels-style) — the default. The merch pair is 3:4
// (960x1280) and the learning-packs pair is 16:9 (1920x1080, landscape),
// so each gets its own box to avoid the <video> default object-fit:fill
// stretching. Landscape entries (aspect-video) also widen the hero column
// below. Add an entry here for any future pair whose source aspect isn't 9:16.
const USE_CASE_VIDEO_ASPECT: Record<string, string> = {
  merch: "aspect-[3/4]",
  "learning-packs": "aspect-video",
};
const DEFAULT_VIDEO_ASPECT = "aspect-[9/16]";

// Featured "pitch demo" banners. Some personas have dedicated pre-rendered
// walkthrough surfaces (/ip-merch-demo, /illustrator-demo — noindex pitch
// mode) that show the full multi-stage workflow far better than a generic
// tool card, so we feature them as prominent CTA banner cards below the hero
// instead of a tools grid. A persona can list more than one — /illustrator-
// demo (sketch → print-ready styled series) is the shared JTBD for BOTH merch
// operators and designers, so it appears on both pages. Copy is held here in
// en/zh and locale-picked, mirroring the demo seeds' own EN/ZH-plus-fallback
// localization (lib/ip_merch_demo.ts / lib/illustrator_demo.ts) rather than
// round-tripping a noindex outreach surface through the 10-locale catalog.
type DemoCopy = { eyebrow: string; title: string; subtitle: string; button: string };
type DemoDef = { key: string; href: string; en: DemoCopy; zh: DemoCopy };

const IP_MERCH_DEMO: DemoDef = {
  key: "ip-merch-demo",
  href: "/ip-merch-demo",
  en: {
    eyebrow: "Live demo",
    title: "See the full IP-merch workflow",
    subtitle:
      "One IP brief → locked character canon → 16-piece sticker pack → retail gift-box mockup → full SKU family. The same engine we run with paid factory customers.",
    button: "Open the IP-merch demo",
  },
  zh: {
    eyebrow: "在线演示",
    title: "查看完整 IP 周边设计工作流",
    subtitle:
      "一份 IP 简报 → 锁定角色设定 → 16 张表情贴纸包 → 零售礼盒样机 → 完整 SKU 家族。与我们为付费工厂客户运行的是同一套引擎。",
    button: "打开 IP 周边演示",
  },
};

const ILLUSTRATOR_DEMO: DemoDef = {
  key: "illustrator-demo",
  href: "/illustrator-demo",
  en: {
    eyebrow: "Live demo",
    title: "Turn one sketch into a styled series",
    subtitle:
      "One hand-drawn sketch → 4 finished aesthetic candidates (heritage mineral, ink & watercolor, Q-cute…) → lock a style → batch-render the same subject, print-ready and series-consistent.",
    button: "Open the illustrator demo",
  },
  zh: {
    eyebrow: "在线演示",
    title: "一张草图，生成整套风格系列",
    subtitle:
      "一张手绘草图 → 4 个成品美学候选（矿物重彩 / 水墨淡彩 / Q 版水彩…）→ 锁定风格 → 批量生成同一主题，可直接印刷、系列风格统一。",
    button: "打开插画师演示",
  },
};

const USE_CASE_DEMO: Record<string, DemoDef[]> = {
  "for-merch-operators": [IP_MERCH_DEMO, ILLUSTRATOR_DEMO],
  "for-designers": [ILLUSTRATOR_DEMO],
};

// Before/after example images per persona. Each caption is authored at
// `useCasePage.<slug>.examples.<key>` and the block renders only where its
// title exists, so a locale without the copy shows nothing rather than keys.
// Provenance is part of the caption, not a footnote: every example says
// whether it is a real photo (with permission) or a generated illustration.
type UseCaseExample = { key: string; src: string; alt: string };
const USE_CASE_EXAMPLES: Record<string, UseCaseExample[]> = {
  "for-photographers": [
    {
      key: "plan",
      // Our portrait-retouching-blueprint template example (public on its page).
      src: "/images/retouching/portrait-retouching-plan.jpg",
      alt: "Portrait retouching plan marked region by region beside the retouched result",
    },
    {
      // curify-gallery smm_daily/2026-09-01-retouching/demos/retouch-portrait-demo-09-10:
      // synthetic subject from our own prompt, rebuilt as the clean replacement
      // for the client-spec render that /nano-template/studio-digital-backdrop-scene
      // examples were cut from. Do NOT swap in those template examples.
      key: "backdrops",
      src: "/images/retouching/locked-subject-backdrops.jpg",
      alt: "The same person, clothes and pose on three backdrops: grey studio, white sweep and a city street at golden hour",
    },
    {
      key: "twilight",
      src: "/images/real_estate/virtual-twilight-before-after.jpg",
      alt: "Virtual twilight: a house as a flat daytime photo and as a dusk shot with lit windows",
    },
    {
      // lead-010 FZH_8528, published with the property's authorization (2026-10-08).
      key: "hotel",
      src: "/images/real_estate/hotel-room-before-after.jpg",
      alt: "Hotel room before and after editing: brightened, window view recovered, beds smoothed",
    },
  ],
};

function UseCaseVideo({
  slug,
  videoKey,
  lang,
  aspectClass,
  transcript,
  transcriptLabel,
}: {
  slug: string;
  videoKey: string;
  lang: "en" | "cn";
  /** Tailwind aspect class for the video box (source aspect varies by
   *  pair — 9:16 default, 3:4 for merch). Paired with object-contain so a
   *  mismatched source letterboxes instead of stretching. */
  aspectClass: string;
  /** Locale-picked transcript text. Rendered inside a collapsed
   *  <details> below the video so it stays crawlable by Google
   *  (text inside closed details is indexed) without polluting
   *  the hero's visual rhythm. Empty / missing → no accordion. */
  transcript?: string;
  transcriptLabel: string;
}) {
  // Track video plays so use-case page engagement is measurable. Without
  // this, /use-cases/[slug] looked like 0 key actions in the actions-per-
  // route rollup despite being the primary engagement on these pages.
  const { trackVideoPlay } = useVideoTracking(
    `use-case-${slug}`,
    // "page": the backend ContentType enum has no use_case_video value and
    // silently drops unknown types; content_id keeps these distinguishable.
    "page",
    "cards",
  );
  // CdnVideo rewrites the /video/... path to the GCS bucket
  // (gs://curify-static/video). The local public/video/ files are
  // gitignored — only the CDN copy is served in production. Drop a
  // new pair into public/video/ then run scripts/sync_large_assets.sh.
  //
  // Source videos are vertical (9:16, phone-shot / TikTok-Reels-style),
  // so the container matches that aspect — using aspect-video (16:9)
  // would either letterbox heavily or crop the video.
  const src = `/video/use-case-${videoKey}-${lang}.mp4`;
  // Split on double-newline → paragraph; preserve single newlines as
  // soft breaks via whitespace-pre-line so the CN block structure
  // (multiple short lines per section) survives the render round-trip.
  const paragraphs = transcript
    ? transcript.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
    : [];

  return (
    <div className="w-full">
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 shadow-sm">
        <CdnVideo
          src={src}
          controls
          playsInline
          preload="metadata"
          className={`${aspectClass} w-full bg-black object-contain`}
          onPlay={trackVideoPlay}
        />
      </div>
      {paragraphs.length > 0 && (
        <details className="mt-3 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-700">
          <summary className="cursor-pointer select-none font-medium text-neutral-800 hover:text-purple-700">
            {transcriptLabel}
          </summary>
          <div className="mt-3 space-y-3">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line leading-relaxed text-neutral-600">
                {p}
              </p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function LearningMaterialCard({ material }: { material: LearningMaterial }) {
  const t = useTranslations("actionButtons");
  const requireAuth = useRequireAuth();
  const { trackAction } = useTracking();
  const [isDownloading, setIsDownloading] = useState(false);
  const isDownloadingRef = useRef(false);

  const handleDownload = async () => {
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;
    if (!requireAuth("download_learning_material")) { isDownloadingRef.current = false; return; }

    try {
      setIsDownloading(true);
      const res = await templatePacksService.downloadPack({ template_id: material.templateId });
      if (!res?.success || !res?.download_url) throw new Error(res?.message || "Missing download_url");
      const a = document.createElement("a");
      a.href = res.download_url;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      trackAction({ contentId: material.templateId, contentType: "nano_inspiration_template_card" as const, viewMode: "list" as const }, "download");
    } catch {
      alert(t("batchDownloadFailed"));
    } finally {
      setIsDownloading(false);
      isDownloadingRef.current = false;
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
      {material.coverImage ? (
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
          <CdnImage
            src={material.coverImage}
            alt={material.title}
            fill
            className="object-cover"
          />
        </div>
      ) : (
        // Fallback for templates that have no inspiration records yet —
        // a soft purple-tinted swatch with a Download glyph so the card
        // still reads as visual rather than three lines of text.
        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100">
          <Download className="h-8 w-8 text-purple-300" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="line-clamp-2 text-sm font-semibold text-neutral-900">{material.title}</div>
        <div className="line-clamp-2 text-xs text-neutral-500">{material.description}</div>
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading}
          className="mt-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {isDownloading ? t("downloadingPack") : t("downloadPack")}
        </button>
      </div>
    </div>
  );
}

// Persona → Solution (the 6 in docs/positioning-solutions-and-site-ia.md). Drives
// a small Solution-name eyebrow on the persona hero so a user who clicked a
// home Solution card lands on a page that visibly confirms the same Solution
// (entry → landing consistency). Label text is reused from home.solutions
// (already localized in 10 locales) — no new strings, crafted persona copy
// below is untouched.
const PERSONA_SOLUTION: Record<string, string> = {
  "for-merch-operators": "merch",
  "for-dtc-brands": "merch",
  "for-designers": "design",
  "for-parents": "education",
  "for-esl-learners": "education",
  "for-publishers": "education",
  "for-creators": "video",
  "for-marketers": "marketing",
  "for-programmatic-seo": "marketing",
};

export default function UseCaseClient({
  slug,
  exampleItems,
  tools,
  learningMaterials,
  workflow,
}: {
  slug: string;
  /** Server-rendered <TopicWorkflow> ladder for personas mapped in
   *  PERSONA_WORKFLOW_PRESET (page.tsx). Passed as a slot because
   *  TopicWorkflow is an async server component and this file is a client
   *  component — and because the ladder must stay the single source shared
   *  with /topics/<slug>. Null for personas without a mapped workflow. */
  workflow?: React.ReactNode;
  /** Flattened example items for the ExampleImagesGrid (2026-06-29
   *  swap from NanoInspirationRow / template-list UI). Each item is
   *  one rendered inspiration, filtered server-side to this use-case. */
  exampleItems: Array<{
    id: string;
    title: string;
    preview: string;
    templateId: string;
  }>;
  tools: ToolDef[];
  learningMaterials?: LearningMaterial[];
}) {
  const t = useTranslations("useCasePage");
  const tGlobal = useTranslations();
  const tSol = useTranslations("home.solutions");
  const solutionKey = PERSONA_SOLUTION[slug];
  const solutionName = solutionKey ? tSol(`items.${solutionKey}.label` as never) : null;
  const locale = useLocale();
  const title = t(`${slug}.title` as never);
  // P0 #3 — blog categories that match this persona. Drives the
  // "Related reading" block at the bottom. See docs/interconnection.md.
  const relatedBlogCategories = PERSONA_BLOG_CATEGORIES[slug] ?? [];
  // B2B pages get a "Built for teams" badge + a one-line "APIs available
  // on request" note in the hero. Visible packaging = the dev-shop
  // guardrail (see docs/interconnection.md "B2B tier").
  const isB2B = getUseCaseBySlug(slug)?.tier === "b2b";
  // Optional explainer video on the right side of the hero. Only the
  // slugs in USE_CASE_VIDEO_KEY have a video pair under /public/video/.
  const videoKey = USE_CASE_VIDEO_KEY[slug];
  // Optional featured pitch-demo banner cards (see USE_CASE_DEMO). Copy is
  // locale-picked (zh → zh, else en) to match each demo surface's own
  // EN/ZH-plus-fallback localization.
  const demos = (USE_CASE_DEMO[slug] ?? []).map((d) => ({
    key: d.key,
    href: d.href,
    copy: locale === "zh" ? d.zh : d.en,
  }));
  // Share button props — ShareButton auto-prepends curify-ai.com on
  // relative URLs. Tracking uses contentType "page" + slug as
  // contentId so analytics groups shares per persona page.
  const { trackAction } = useTracking();
  const shareTitle = title;
  const shareText = t(`${slug}.subtitle` as never);
  const shareTracking = {
    contentId: slug,
    contentType: "page" as const,
  };
  const handleShareTracked = useCallback(
    () => trackAction(shareTracking, "share"),
    [trackAction, shareTracking],
  );
  // Track featured-demo CTA clicks so page engagement shows up in the
  // actions-per-route rollup (same contentType "page" as share). contentId
  // is `<slug>::<demoKey>` so analytics can tell which demo + which page.
  const handleDemoClick = useCallback(
    (demoKey: string) =>
      trackAction({ contentId: `${slug}::${demoKey}`, contentType: "page" as const }, "click"),
    [trackAction, slug],
  );

  return (
    <main className="mx-auto max-w-[1600px] px-4 pt-3 pb-8 sm:px-6 lg:px-8">
      {/* Hero — text block + optional explainer video CENTERED on the
          page per 2026-06-29 polish. The whole block caps at ~1100px
          and centers horizontally so the eye lands on the hero before
          scanning sideways to the (now narrower) page width. lg+ keeps
          the text-then-video row; smaller stacks vertically. Single
          max-w on the text section keeps title / subtitle / bullets /
          B2B line in one consistent reading column. */}
      <div className="mx-auto mb-10 flex max-w-[1100px] flex-col items-center justify-center gap-8 text-center lg:flex-row lg:items-start lg:gap-16 lg:text-left">
      <section className={videoKey ? "max-w-3xl lg:flex-1" : "w-full"}>
        {solutionName && (
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-purple-600">
            {solutionName}
          </p>
        )}
        {isB2B && (
          <span className="mb-3 inline-flex items-center rounded-full border border-purple-300 bg-purple-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-purple-800">
            {tGlobal("interconnection.builtForTeams")}
          </span>
        )}
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">
            {title}
          </h1>
          <div className="flex-shrink-0 pt-1">
            <ShareButton
              url={`/use-cases/${slug}`}
              title={shareTitle}
              text={shareText}
              onShared={handleShareTracked}
            />
          </div>
        </div>
        <p className="mt-3 text-lg font-semibold text-purple-700">
          {t(`${slug}.subtitle` as never)}
        </p>
        <p className="mt-3 text-base text-neutral-600">
          {t(`${slug}.description` as never)}
        </p>

        {/* Lead capture, above the bullets rather than below them. This used to
            be a bare inline text link at the FOOT of the hero — the only route
            from a persona page to a human, placed after everything else and
            styled like prose. Now it is the first thing under the pitch, and it
            takes the address here instead of sending the reader to /contact.
            text-left because the hero centres on mobile and centred form fields
            read badly. */}
        {isB2B && (
          <div className="mt-5 text-left">
            <p className="mb-2.5 text-sm font-medium text-neutral-700">
              <span aria-hidden="true" className="mr-1.5">⚡</span>
              {t.has(`${slug}.inquiry.lead` as never) ? t(`${slug}.inquiry.lead` as never) : tGlobal("interconnection.leadCaptureLead")}
            </p>
            <InlineContactCapture
              className="max-w-xl"
              source={`use-case:${slug}`}
              subject={title}
              cta={t.has(`${slug}.inquiry.cta` as never) ? t(`${slug}.inquiry.cta` as never) : tGlobal("interconnection.leadCaptureCta")}
              note={t.has(`${slug}.inquiry.note` as never) ? t(`${slug}.inquiry.note` as never) : undefined}
              trackingId={`${slug}::contact-scope`}
            />
          </div>
        )}

        <ul className="mt-5 space-y-2">
          {BULLET_KEYS.filter((key) => t.has(`${slug}.${key}` as never)).map((key) => (
            <li key={key} className="flex items-start gap-2 text-sm text-neutral-700">
              <span className="mt-0.5 text-purple-500">✓</span>
              {t(`${slug}.${key}` as never)}
            </li>
          ))}
        </ul>

      </section>

        {videoKey && (
          <div className={`mx-auto w-full lg:mx-0 lg:flex-shrink-0 ${
            (USE_CASE_VIDEO_ASPECT[videoKey] ?? DEFAULT_VIDEO_ASPECT) === "aspect-video"
              ? "max-w-[560px] lg:w-[460px]"   // landscape (16:9) needs a wider column
              : "max-w-[320px] lg:w-[280px]"    // portrait default
          }`}>
            <UseCaseVideo
              slug={slug}
              videoKey={videoKey}
              lang={locale === "zh" ? "cn" : "en"}
              aspectClass={USE_CASE_VIDEO_ASPECT[videoKey] ?? DEFAULT_VIDEO_ASPECT}
              transcript={
                (useCaseTranscripts as Record<string, { en?: string; cn?: string }>)
                  [videoKey]?.[locale === "zh" ? "cn" : "en"]
              }
              transcriptLabel={tGlobal("interconnection.readTranscript")}
            />
          </div>
        )}
      </div>

      {slug === "for-photographers" && t.has(`${slug}.outsourcing.title` as never) && (
        <section className="mb-12 space-y-6" aria-labelledby="outsourcing-title">
          <h2 id="outsourcing-title" className="text-2xl font-bold">{t(`${slug}.outsourcing.title` as never)}</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className="rounded-xl border border-neutral-200 p-5">
                <h3 className="font-semibold">{i + 1}. {t(`${slug}.outsourcing.steps.${i}.0` as never)}</h3>
                <p className="mt-2 text-sm leading-6">{t(`${slug}.outsourcing.steps.${i}.1` as never)}</p>
              </li>
            ))}
          </ol>
          <div className="space-y-5">
            {[0, 1, 2].map((i) => <div key={i}>
              <h3 className="font-semibold">{t(`${slug}.outsourcing.faq.${i}.0` as never)}</h3>
              <p className="mt-2 text-sm leading-6">{t(`${slug}.outsourcing.faq.${i}.1` as never)}</p>
            </div>)}
          </div>
          <nav className="flex flex-wrap gap-4 text-purple-700 underline" aria-label={t(`${slug}.outsourcing.title` as never)}>
            <IntlLink href="/blog/wedding-photo-retouching-cost">{t(`${slug}.outsourcing.cost` as never)}</IntlLink>
            <IntlLink href="/tools/wedding-photo-editing">{t(`${slug}.outsourcing.editor` as never)}</IntlLink>
            <IntlLink href="/tools/product-photo-retouching-service">{t(`${slug}.outsourcing.product` as never)}</IntlLink>
            {t.has(`${slug}.outsourcing.checklist` as never) && <IntlLink href="/resources/ai-photo-retouching-quality-checklist" locale="en">{t(`${slug}.outsourcing.checklist` as never)}</IntlLink>}
          </nav>
        </section>
      )}

      {slug === "for-photographers" && <WeddingRetouchEvidence locale={locale} source={`use-case/${slug}`} />}

      {(USE_CASE_EXAMPLES[slug]?.length ?? 0) > 0 &&
        t.has(`${slug}.examples.title` as never) && (
          <section className="mb-10">
            <h2 className="mb-4 text-xl font-bold text-neutral-900">
              {t(`${slug}.examples.title` as never)}
            </h2>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {USE_CASE_EXAMPLES[slug]
                .filter((ex) => t.has(`${slug}.examples.${ex.key}` as never))
                .map((ex) => (
                  <figure key={ex.key}>
                    <CdnImage className="w-full rounded-xl shadow" src={ex.src} alt={ex.alt} />
                    <figcaption className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {t(`${slug}.examples.${ex.key}` as never)}
                    </figcaption>
                  </figure>
                ))}
            </div>
          </section>
        )}

      {t.has(`${slug}.case.title` as never) && (
        <section className="mb-10 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 sm:p-8">
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
            {t(`${slug}.case.eyebrow` as never)}
          </div>
          <h2 className="mt-1.5 text-lg font-bold text-neutral-900">
            {t(`${slug}.case.title` as never)}
          </h2>

          <p className="mt-3 text-sm text-neutral-700">
            <span className="font-semibold text-neutral-900">
              {t(`${slug}.case.inputLabel` as never)}{" "}
            </span>
            {t(`${slug}.case.input` as never)}
          </p>

          {/* The shipped ladder from lib/topic_workflows.ts — identical to
              /topics/merch, so the steps stay in one place and every step
              links to the template that actually produces it. */}
          {workflow && <div className="mt-3 -mx-1">{workflow}</div>}

          {t.has(`${slug}.case.cost` as never) && (
            <p className="mt-4 text-sm text-neutral-600">
              <span className="font-semibold text-neutral-900">
                {t(`${slug}.case.costLabel` as never)}{" "}
              </span>
              {t(`${slug}.case.cost` as never, {
                credits: IMAGE_GENERATION_CREDITS,
              } as never)}
            </p>
          )}

          {t.has(`${slug}.case.ctaHref` as never) && (
            <IntlLink
              href={t(`${slug}.case.ctaHref` as never)}
              onClick={() => handleDemoClick("case-cta")}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 underline-offset-2 hover:underline"
            >
              {t(`${slug}.case.ctaLabel` as never)}
              <span aria-hidden="true">→</span>
            </IntlLink>
          )}
        </section>
      )}

      {/* Learning Materials (for-parents) or Tools (other use cases) */}
      {learningMaterials && learningMaterials.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-bold text-neutral-900">
            {t("learningMaterialsHeading")}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {learningMaterials.map((m) => (
              <LearningMaterialCard key={m.templateId} material={m} />
            ))}
          </div>
        </section>
      ) : (tools.length > 0 || demos.length > 0) && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-bold text-neutral-900">
            {t("toolsHeading")}
          </h2>
          {/* Demos and tools share ONE grid so the cards are the same size.
              ToolsGrid renders its own wrapper, so it gets `contents` — its
              children then become direct grid items of this container instead
              of a nested grid with its own track sizing. */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {demos.map((demo) => (
              <IntlLink
                key={demo.key}
                href={demo.href}
                onClick={() => handleDemoClick(demo.key)}
                className="group flex h-full flex-col justify-between rounded-2xl border border-gray-100 bg-white bg-[linear-gradient(135deg,_#E0E7FF_0%,_#F0F4FF_100%)] p-5 shadow-lg transition-shadow hover:shadow-xl"
              >
                <div className="flex-grow">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-purple-600">
                    {demo.copy.eyebrow}
                  </div>
                  <h3 className="mb-2 text-lg font-bold text-gray-900">
                    {demo.copy.title}
                  </h3>
                  <p className="mb-4 line-clamp-3 text-sm text-gray-600">
                    {demo.copy.subtitle}
                  </p>
                </div>
                <span className="relative mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#5a50e5] to-[#7f76ff] px-4 py-2 text-center font-bold text-white shadow-lg transition-opacity duration-300 group-hover:opacity-90">
                  {demo.copy.button}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </IntlLink>
            ))}
            {tools.length > 0 && <ToolsGrid tools={tools} gridClassName="contents" />}
          </div>
        </section>
      )}

      {/* Example grid — swap from NanoInspirationRow (template-list UI)
          to ExampleImagesGrid (per-example tiles) on 2026-06-29 so the
          visual matches /topics/<slug> + /search results. */}
      {exampleItems.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-neutral-900">
            {t("templatesHeading", { title })}
          </h2>
          <ExampleImagesGrid
            items={exampleItems}
            locale={locale}
            showCaption
          />
        </section>
      )}

      {/* P0 #3 — Related reading from the blog categories that match
          this persona. Sits between the templates grid and the sibling
          persona chips so the page closes with content depth, then a
          cross-link back into other personas. */}
      {relatedBlogCategories.length > 0 && (
        <RelatedBlogsByCategory
          categories={relatedBlogCategories}
          locale={locale}
          max={8}
          pinnedSlugs={PERSONA_PINNED_BLOGS[slug]}
          heading={tGlobal("interconnection.relatedReading", {
            defaultValue: "Related reading",
          })}
        />
      )}

      {/* Explore other use cases — cross-link to the five sibling
          persona pages. UseCaseChipsRow filters its source list to the
          slugs we pass, in order, and renders nothing if empty. */}
      <section className="mt-12 border-t border-neutral-200 pt-8">
        <h2 className="mb-4 text-xl font-bold text-neutral-900">
          {t("exploreOtherHeading")}
        </h2>
        <UseCaseChipsRow
          filterTo={USE_CASES.filter((uc) => uc.slug !== slug).map((uc) => uc.slug)}
        />
      </section>

      {/* Bottom-left share — second chance to share once the reader has
          scrolled the full page. Same ShareButton + tracking pattern as
          the top-right placement so analytics counts both. */}
      <div className="mt-8 flex justify-start">
        <ShareButton
          url={`/use-cases/${slug}`}
          title={shareTitle}
          text={shareText}
          onShared={handleShareTracked}
        />
      </div>
    </main>
  );
}
