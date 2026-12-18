"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAtom } from "jotai";
import { Bookmark } from "lucide-react";

import CdnImage from "@/app/[locale]/_components/CdnImage";
import type { NanoTemplateStripCard } from "@/lib/nano_pure";
import {
  makeNanoTemplateUrl,
  getLocaleFromPath,
} from "@/lib/nano_pure";
import { useClickTracking, useViewTracking, useTracking } from "@/services/useTracking";
import { userAtom, drawerAtom } from "@/app/atoms/atoms";

// Template strip — compact one-row-per-template UI to differentiate
// template-listing surfaces (this) from example-grid surfaces
// (ExampleImagesGrid). Each row is a Link to /nano-template/<slug>
// with a small thumbnail icon (left), template name (center), and
// save-bookmark button (right).
//
// Mount sites (2026-06-29 swap):
//   - HomeClient legacy fallback (when gallery snapshot is empty)
//   - blog/[slug]/NanoBananaExamples ("Popular Template Examples")
//   - nano-template/[slug] "Other templates" section in
//     NanoTemplateDetailClient
//
// Tracking: clicks fire 'CLICK' on content_type
// 'nano_inspiration_template_card' so the new surface coalesces with
// the old card's analytics — the existing row-vs-card split lives in
// view_mode instead ('list' on cards, 'strip' on the new component).

export type TemplateStripCardProps = {
  card: NanoTemplateStripCard;
  /** Tracking prefix — splits clicks per surface in admin SQL.
   *  Defaults to 'template-strip'. */
  trackPrefix?: string;
  visual?: boolean;
};

function TemplateStripCard({ card, trackPrefix = "template-strip", visual = false }: TemplateStripCardProps) {
  const pathname = usePathname();
  const pageLocale = getLocaleFromPath(pathname);
  const t = useTranslations("actionButtons");
  const [user] = useAtom(userAtom);
  const [, setDrawerState] = useAtom(drawerAtom);
  const [saved, setSaved] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const viewRef = useViewTracking(`${trackPrefix}:${card.id}`, "nano_inspiration_template_card", "list");
  const trackCardClick = useClickTracking(
    `${trackPrefix}:${card.id}`,
    "nano_inspiration_template_card",
    "list"
  );
  const { trackAction, track } = useTracking();
  const href = makeNanoTemplateUrl(card.template_id, pageLocale);
  const shareHref = card.first_example_id ? `${href}/example/${encodeURIComponent(card.first_example_id)}` : null;
  // Prefer the preview list, fall back to full. Either way only one
  // thumbnail needed for the strip — pick index 0.
  const thumbnail =
    card.preview_image_urls?.[0] || card.image_urls?.[0] || "";

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault(); // don't follow the parent Link on a save click
    if (saved) return;
    if (!user) {
      track({ contentId: "auth-modal:save-template", contentType: "topic_capsule", actionType: "click" });
      setDrawerState("signin");
      return;
    }
    setSaved(true);
    trackAction(
      {
        contentId: card.id,
        contentType: "nano_inspiration_template_card",
        viewMode: "list",
      },
      "favorite"
    );
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3000);
  };

  return (
    <Link
      href={href}
      data-browse-preview={thumbnail ? JSON.stringify({title:card.category || card.id,image:thumbnail,createHref:`${href}#reproduce`,detailHref:href,shareHref,kind:"template"}) : undefined}
      ref={(node) => { viewRef.current = visual ? node : null; }}
      onClick={trackCardClick}
      className={visual
        ? "group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-purple-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
        : "group relative flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-3 py-2.5 shadow-sm transition-all duration-200 hover:border-neutral-300 hover:shadow-md"}
    >
      {thumbnail ? (
        <div className={visual ? "relative aspect-[4/3] w-full overflow-hidden bg-neutral-50" : "relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-neutral-50"}>
          <CdnImage
            src={thumbnail}
            // Decorative: the <p> below is this link's accessible name, so a
            // non-empty alt makes a screen reader announce the template twice.
            // It also used to carry the SIBLING's full description (18 per
            // page, ~2.4KB of other templates' identity text in indexable
            // markup) — which is how a vocabulary page ranked for "hsk
            // reading" and mbti-generic for "mbti naruto". Same treatment as
            // TopicStrip's identical 48px-thumbnail-plus-label pattern.
            alt=""
            fill
            sizes={visual ? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px" : "48px"}
            className={visual ? "object-cover object-top transition-transform duration-200 group-hover:scale-[1.03]" : "object-cover"}
            loading="lazy"
          />
        </div>
      ) : (
        <div className={visual ? "aspect-[4/3] w-full bg-neutral-100" : "h-12 w-12 flex-shrink-0 rounded-lg bg-neutral-100"} />
      )}

      <div className={visual ? "flex w-full flex-1 flex-col border-t border-neutral-100 p-3" : "min-w-0 flex-1"}>
        <p
          className={visual ? "line-clamp-2 min-h-10 text-sm font-semibold text-neutral-900" : "line-clamp-1 text-sm font-bold text-neutral-900"}
          title={card.category || card.id}
        >
          {card.category || card.id}
        </p>
        {visual && <span className="mt-3 text-xs font-semibold text-purple-700 group-hover:underline">{pageLocale === "zh" ? "查看模板 →" : "View template →"}</span>}
      </div>

      {!visual && <div className="relative flex-shrink-0">
        <button
          type="button"
          onClick={handleSave}
          aria-label={saved ? t("saved") : t("save")}
          className={`inline-flex items-center justify-center rounded-full p-2 transition-colors ${
            saved
              ? "bg-purple-100 text-purple-700"
              : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
        {showSavedToast && (
          <div className="absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 text-xs text-white shadow-lg">
            Saved! View in your workspace →
          </div>
        )}
      </div>}
    </Link>
  );
}

export type TemplateStripProps = {
  cards: NanoTemplateStripCard[];
  /** Tracking prefix per surface (e.g. 'home-fallback-template-strip',
   *  'blog-template-strip', 'other-templates-strip'). */
  trackPrefix?: string;
  visual?: boolean;
  /** Optional cap — defaults to 24. Strips are dense; >24 rows scrolls
   *  out of comfortable view. */
  maxRows?: number;
};

export default function TemplateStrip({
  cards,
  trackPrefix = "template-strip",
  maxRows = 24,
  visual = false,
}: TemplateStripProps) {
  if (cards.length === 0) return null;
  const visible = cards.slice(0, maxRows);
  return (
    <div className={visual ? "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" : "grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}>
      {visible.map((card) => (
        <TemplateStripCard key={card.id} card={card} trackPrefix={trackPrefix} visual={visual} />
      ))}
    </div>
  );
}
