"use client";
import { browseLabels } from "@/lib/browseLabels";


import detailGrid from "@/app/[locale]/_components/DetailBrowseGrid.module.css";
import PromptCard from "@/app/[locale]/(static)/nano-banana-pro-prompts/PromptCard";
import type { NanoPromptBase } from "@/types/nanoPrompts";
import { mixSearchExamples } from "@/lib/gallerySearch";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useClientSearchParams } from "@/lib/useClientSearchParams";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Play, Sparkles } from "lucide-react";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import ShareButton from "@/app/[locale]/_components/ShareButton";
import { SITE_URL } from "@/lib/constants";
import { getCanonicalPath } from "@/lib/canonical";
import { toSlug, buildExampleImageAlt } from "@/lib/nano_pure";
import { intentCtaLabel, intentCtaContentId } from "@/lib/output_intent";
import { useClickTracking, useTracking, useVideoTracking } from "@/services/useTracking";
import { templatePacksService } from "@/services/templatePacks";
import { userAtom, drawerAtom } from "@/app/atoms/atoms";

import CuratedQueryCard from '@/app/[locale]/_components/CuratedQueryCard';
import type { CuratedQueryCardData } from '@/lib/curatedQueryLink';

type Item = {
  id: string;
  title: string;
  preview: string;
  templateId: string;
  params?: Record<string, string>;
  batch?: boolean;
  videoUrl?: string;
};

function getCols() {
  if (typeof window === "undefined") return 1;
  const w = window.innerWidth;
  if (w >= 1280) return 6;  // xl — unlocked by the icon-only sidebar collapse
  if (w >= 1024) return 5;
  if (w >= 640) return 3;
  return 2;
}

function useCols() {
  const [cols, setCols] = useState(1);

  useEffect(() => {
    const onResize = () => setCols(getCols());

    onResize();
    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  return cols;
}

// ── Card ────────────────────────────────────────────────────────────────────

// Cap how many ids ride the URL. 40 covers the typical visible window
// without busting browser URL limits (~8KB). Slides beyond #40 fall
// back to the template-scoped order inside the carousel page.
const CAROUSEL_IDS_CAP = 40;

function ExampleImageCard({
  item,
  locale,
  carouselContext,
  desktopOpensExample = false,
  opensTemplate = false,
  showCaption = false,
  imageContext,
}: {
  item: Item;
  locale: string;
  carouselContext: string; // pre-encoded "&from=...&ids=..."
  /** Template category label, front-loaded into each image's alt text. */
  imageContext?: string;
  /**
   * When true, the tile click on desktop (≥ lg breakpoint, 1024px) routes
   * to /nano-template/[slug]/example/[exampleId] instead of the carousel.
   * Mobile keeps the carousel entry. Set on surfaces where the carousel
   * is fighting the conversion funnel (template detail + example detail
   * pages, where the carousel acts as a viewer of last resort and the
   * example page actually converts at ~37%).
   */
  desktopOpensExample?: boolean;
  /** Curated template collections route artwork directly to its template on every device. */
  opensTemplate?: boolean;
  /**
   * When true, render a one-line truncated caption below the image with
   * the example's title. Off by default (preserves existing surfaces);
   * /search turns it on because the title is a strong relevance cue.
   */
  showCaption?: boolean;
}) {
  const trackClick = useClickTracking(`${item.templateId}:${item.id}`, "nano_inspiration_example_grid", "cards");
  const { trackVideoClick } = useVideoTracking(`${item.templateId}:${item.id}`, "nano_inspiration_example_grid", "cards");
  const { trackAction } = useTracking();
  const hasVideo = Boolean(item.videoUrl);
  const t = useTranslations("actionButtons");
  const [user] = useAtom(userAtom);
  const [, setDrawerState] = useAtom(drawerAtom);
  const [isDownloading, setIsDownloading] = useState(false);
  const isDownloadingRef = useRef(false);

  const tracking = {
    contentId: `${item.templateId}:${item.id}`,
    contentType: "nano_inspiration_example_grid" as const,
    viewMode: "cards" as const,
  };

  const remixHref = (() => {
    const qs = item.params && Object.keys(item.params).length > 0
      ? `?${new URLSearchParams(item.params).toString()}`
      : "";
    return `/${locale}/nano-template/${toSlug(item.templateId)}${qs}#reproduce`;
  })();

  // Append &from=<grid pathname> and &ids=<grid order> so the carousel
  // (a) sequences slides in the same order the user saw on the grid,
  // (b) closes back to the originating page rather than the template-
  //     scoped example detail. carouselContext is computed once in the
  //     parent so every card on this grid shares the same slice.
  const carouselHref = getCanonicalPath(
    locale,
    `/carousel/template-example/${toSlug(item.templateId)}/${encodeURIComponent(item.id)}?media=${hasVideo ? "video" : "image"}${carouselContext}`,
  );

  // Desktop variant: skip the carousel, go straight to the example detail
  // page. Same URL pattern as the share URL but locale-prefixed for the
  // app router.
  const examplePageHref = `/${locale}/nano-template/${toSlug(item.templateId)}/example/${encodeURIComponent(item.id)}`;

  const shareUrl = `${SITE_URL}/${locale}/nano-template/${toSlug(item.templateId)}/example/${encodeURIComponent(item.id)}`;

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;
    if (!user) { setDrawerState("signin"); isDownloadingRef.current = false; return; }

    try {
      setIsDownloading(true);
      const res = await templatePacksService.downloadPack({ template_id: item.templateId });
      if (!res?.success || !res?.download_url) throw new Error(res?.message || "Missing download_url");
      const a = document.createElement("a");
      a.href = res.download_url;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      trackAction(tracking, "download");
    } catch {
      alert(t("batchDownloadFailed"));
    } finally {
      setIsDownloading(false);
      isDownloadingRef.current = false;
    }
  };

  // Two Link wrappers exist only when desktopOpensExample is on — one
  // visible <lg (mobile), one ≥lg (desktop). The duplicated CdnImage is
  // fine: Next.js will only request the asset once thanks to the src dedup,
  // and only one of the two anchors is in the layout tree at any viewport.
  const inner = (
    <>
      <CdnImage
        src={item.preview}
        alt={buildExampleImageAlt(item, imageContext)}
        className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        loading="lazy"
      />
      {hasVideo && (
        <span
          aria-label={browseLabels(locale).play}
          className="pointer-events-none absolute left-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white shadow-sm backdrop-blur-sm"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
      )}
      <div className="absolute inset-0 flex items-end justify-center bg-black/0 pb-4 opacity-0 transition-colors duration-200 group-hover:bg-black/20 group-hover:opacity-100">
        <span className="rounded-full bg-white/90 px-4 py-1.5 text-xs font-bold text-neutral-900 shadow backdrop-blur-sm">
          {opensTemplate ? browseLabels(locale).template : hasVideo ? browseLabels(locale).play : browseLabels(locale).prompt} →
        </span>
      </div>
    </>
  );

  const tileOnClick = () => {
    trackClick();
    if (hasVideo) trackVideoClick();
  };

  return (
    <div data-browse-preview={!hasVideo && !item.batch ? JSON.stringify({title:item.title,image:item.preview,createHref:remixHref,detailHref:examplePageHref,kind:"template"}) : undefined} className="group rounded-3xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {opensTemplate ? (
        <Link href={getCanonicalPath(locale, `/nano-template/${toSlug(item.templateId)}`)} onClick={tileOnClick} className="block relative overflow-hidden rounded-t-3xl">
          {inner}
        </Link>
      ) : desktopOpensExample ? (
        <>
          {/* Mobile: carousel (Pinterest-style binge stays available) */}
          <Link
            href={carouselHref}
            prefetch={false}
            onClick={tileOnClick}
            className="block lg:hidden relative overflow-hidden rounded-t-3xl"
          >
            {inner}
          </Link>
          {/* Desktop: skip carousel, send to example detail (~37% replicate
              rate vs ~4% in the carousel). Only enabled on template + example
              pages where the carousel was eating conversion. */}
          <Link
            href={examplePageHref}
            onClick={tileOnClick}
            className="hidden lg:block relative overflow-hidden rounded-t-3xl"
          >
            {inner}
          </Link>
        </>
      ) : (
        <Link
          href={carouselHref}
          prefetch={false}
          onClick={tileOnClick}
          className="block relative overflow-hidden rounded-t-3xl"
        >
          {inner}
        </Link>
      )}

      {showCaption && item.title && (
        <p
          className="px-3 pt-2 text-sm font-bold text-neutral-900 line-clamp-2"
          title={item.title}
        >
          {item.title}
        </p>
      )}
      <div className="flex items-center justify-between px-3 py-2">
        {item.batch ? (
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-sm font-semibold text-purple-700 transition-colors hover:bg-purple-100 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {isDownloading ? t("downloadingPack") : t("downloadPack")}
          </button>
        ) : (
          <Link
            href={remixHref}
            onClick={() => {
              // Intent-CTA press instrumentation (2026-07-07). This CTA
              // previously fired no event at all — the intent-lift gate had no
              // meter on this surface. content_id encodes template + intent.
              trackAction(
                {
                  contentId: intentCtaContentId(item.templateId),
                  contentType: "nano_inspiration_example_grid",
                  viewMode: "cards",
                },
                "click",
              );
              document.getElementById("reproduce")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-sm font-semibold text-purple-700 transition-colors hover:bg-purple-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {locale === "en" ? intentCtaLabel(item.templateId, t("remixThis")) : t("remixThis")}
          </Link>
        )}
        <ShareButton
          compact
          iconOnly
          url={shareUrl}
          title={item.title || item.id}
          text={`Check out this Nano Banana example: ${item.title || item.id}`}
          onShared={() => trackAction(tracking, "share")}
        />
      </div>
    </div>
  );
}

// ── Grid ────────────────────────────────────────────────────────────────────

export default function ExampleImagesGrid({
  items,
  maxRows = 3,
  locale = "en",
  batch = false,
  desktopOpensExample = false,
  opensTemplate = false,
  topRightCell,
  desktopHideFirstN = 0,
  showCaption = false,
  fixedCols,
  featuredContent,
  imageContext,
  curatedQueries = [],
  showAllExamples = false,
  galleryPrompts = [],
}: {
  curatedQueries?: CuratedQueryCardData[];
  galleryPrompts?: NanoPromptBase[];
  /** Small curated galleries can expose every example in the initial HTML. */
  showAllExamples?: boolean;
  items: Item[];
  maxRows?: number;
  locale?: string;
  batch?: boolean;
  /** See ExampleImageCard — bypasses the carousel on desktop. */
  desktopOpensExample?: boolean;
  /** Curated template collections route artwork directly to its template on every device. */
  opensTemplate?: boolean;
  /** Optional cell pinned to row 1, rightmost column (WC calendar widget etc.) */
  topRightCell?: React.ReactNode;
  /**
   * On desktop (≥ lg) only, hide the first N grid items — used when a
   * companion rail (MoreLikeThisRail) already renders those first N
   * thumbnails above the fold. Mobile / tablet show all items because
   * the rail is hidden there. We also bump the visible window by N so
   * the desktop total card count stays roughly equal to mobile's.
   */
  desktopHideFirstN?: number;
  /** Render a 1-line title caption below each thumbnail (used on /search). */
  showCaption?: boolean;
  /** Template category label (e.g. "Anime MBTI Infographic"), used to build
   *  descriptive alt text. Optional: omitting it falls back to the example
   *  title + params, so existing call sites keep working unchanged. */
  imageContext?: string;
  /** Force a fixed column count (e.g. blog embeds). Undefined = responsive default, so all existing call sites are unaffected. */
  fixedCols?: number;
  featuredContent?: React.ReactNode;
}) {
  const responsiveCols = useCols();
  const cols = fixedCols ?? responsiveCols;
  // Extend the visible window by desktopHideFirstN so desktop shows the
  // same number of cards "below the rail" as mobile would show in the
  // full grid. Otherwise hiding 2 would leave desktop with 2 fewer
  // visible items at all viewports.
  const limit = cols * maxRows + (desktopHideFirstN > 0 ? desktopHideFirstN : 0);

  const [expanded, setExpanded] = useState(false);

  const combined = mixSearchExamples(items, galleryPrompts);
  const visible = showAllExamples || expanded ? combined : combined.slice(0, limit);

  // Pre-compute the carousel context string (from + ids) once per render
  // so every card on this grid shares the same slice. usePathname /
  // useSearchParams give us the current page URL to return to on close.
  const pathname = usePathname();
  const searchParams = useClientSearchParams();
  const carouselContext = useMemo(() => {
    const qs = searchParams?.toString();
    const from = `${pathname}${qs ? `?${qs}` : ""}`;
    const ids = items.slice(0, CAROUSEL_IDS_CAP).map((it) => it.id).join(",");
    return `&from=${encodeURIComponent(from)}&ids=${encodeURIComponent(ids)}`;
  }, [pathname, searchParams, items]);

  return (
    <div>
      <div className={featuredContent ? detailGrid.grid : fixedCols === 2 ? "grid grid-cols-2 gap-3" : fixedCols === 4 ? "grid grid-cols-2 gap-3 sm:grid-cols-4" : fixedCols === 6 ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6"}>
        {featuredContent && <div className={detailGrid.lead}>{featuredContent}</div>}
        {topRightCell ? (
          <div className="col-start-2 row-start-1 sm:col-start-3 lg:col-start-5 xl:col-start-6">
            {topRightCell}
          </div>
        ) : null}
        {visible.map((entry, i) => {
          if (entry.kind === 'gallery') return <div key={`gallery:${entry.item.id}`} data-search-source="gallery"><PromptCard prompt={entry.item} /></div>;
          const it = entry.item;
          // Hide the first N items on desktop only — they're already
          // visible in the companion rail above the fold. Mobile shows
          // all items because the rail is hidden there.
          const hideOnDesktop = i < desktopHideFirstN;
          if (hideOnDesktop) {
            return (
              <div key={it.id} className="lg:hidden">
                <ExampleImageCard
                  item={{ ...it, batch: it.batch ?? batch }}
                  locale={locale}
                  carouselContext={carouselContext}
                  desktopOpensExample={desktopOpensExample}
                  opensTemplate={opensTemplate}
                  showCaption={showCaption}
                  imageContext={imageContext}
                />
              </div>
            );
          }
          const queryIndex = (i + 1) % 6 === 0 ? Math.floor(i / 6) : (i === visible.length - 1 && i < 5 ? 0 : -1);
          const queryCard = queryIndex >= 0 && queryIndex < 3 ? curatedQueries[queryIndex] : undefined;
          return (
            <Fragment key={it.id}>
              <ExampleImageCard
                // Per-item batch wins (topic-page mixed-template grids stamp
                // each item with its parent template's flag); grid-level
                // batch is the fallback for single-template surfaces.
                item={{ ...it, batch: it.batch ?? batch }}
                locale={locale}
                carouselContext={carouselContext}
                desktopOpensExample={desktopOpensExample}
                opensTemplate={opensTemplate}
                showCaption={showCaption}
                imageContext={imageContext}
              />
              {queryCard && <CuratedQueryCard card={queryCard} locale={locale} rank={queryIndex + 1} />}
            </Fragment>
          );
        })}
      </div>

      {!showAllExamples && combined.length > limit && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            {expanded ? "See less" : `See more (${combined.length - limit})`}
          </button>
        </div>
      )}
    </div>
  );
}
