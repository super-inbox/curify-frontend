"use client";

import { useCallback, useEffect, useRef } from "react";
import { apiClient } from "@/services/api";
import { API_BASE } from "@/lib/constants";
import { isFirstPreviewShareVisit, readPreviewShareVisit } from "@/lib/browsePreviewShare";

export type ContentType =
  | "inspiration"
  | "nano_inspiration"
  | "nano_inspiration_example_grid"
  | "nano_inspiration_template_card"
  | "nano_inspiration_reproduce_section"
  | "nano_gallery"
  | "topic_capsule"
  | "tag_capsule"
  | "menu_link"
  | "breadcrumb"
  | "prev_next"
  | "mbti_quiz"
  | "page"
  | "etsy_pack"
  | "tool_card";

export type ActionType =
  | "view"
  | "click"
  | "copy"
  | "favorite"
  | "share"
  | "generate"
  | "remix"
  | "download"
  | "search"
  | "search_noresult"
  | "search_lowresult"
  | "video_click"
  | "video_play";

export type ViewMode = "list" | "cards";

export interface TrackingOptions {
  searchId?: string;
  eventMetadata?: Record<string,unknown>;
  contentId: string;
  contentType: ContentType;
  actionType: ActionType;
  viewMode?: ViewMode;
  currentPageRoute?: string;
}

export interface TrackingTarget {
  contentId: string;
  contentType: ContentType;
  viewMode?: ViewMode;
}

const TRACK_ENDPOINT = "/interactions/track";
const SESSION_KEY = "_curify_session_id";

// Route patterns ordered most-specific first.
// current_page_route is normalised for backend aggregation.
const LOCALE_PREFIX = /^\/[a-z]{2}(?=\/|$)/;

const ROUTE_PATTERNS: [RegExp, string][] = [
  // Carousel routes that actually exist under app/[locale]/(static)/carousel/.
  // Match these BEFORE the generic /nano-template/* patterns so a path that
  // happens to contain both segments doesn't fall through to the wrong one.
  [/\/carousel\/prompt-gallery\/[^/]+$/,      "/carousel/prompt-gallery/[id]"],
  [/\/carousel\/template-example\/[^/]+\/[^/]+$/, "/carousel/template-example/[slug]/[exampleId]"],
  // Legacy carousel pattern — kept for any lingering links.
  [/\/nano-template\/[^/]+\/carousel\/[^/]+$/, "/nano-template/[slug]/carousel/[exampleId]"],
  [/\/nano-template\/[^/]+\/example\/[^/]+$/, "/nano-template/[slug]/example/[exampleId]"],
  [/\/nano-template\/[^/]+$/,                 "/nano-template/[slug]"],
  [/\/nano-banana-pro-prompts\/tag\/[^/]+$/,  "/nano-banana-pro-prompts/tag/[slug]"],
  [/\/nano-banana-pro-prompts\/[^/]+$/,       "/nano-banana-pro-prompts/[id]"],
  [/\/topics\/[^/]+$/,                        "/topics/[slug]"],
  [/\/use-cases\/[^/]+$/,                     "/use-cases/[slug]"],
  [/\/tools\/[^/]+$/,                         "/tools/[slug]"],
  [/\/blog\/[^/]+$/,                          "/blog/[slug]"],
  [/\/magic\/[^/]+$/,                         "/magic/[id]"],
  [/\/project_details\/[^/]+$/,               "/project_details/[id]"],
];

function normalizeRoute(pathname: string): string {
  // Strip locale prefix (e.g. /zh, /fr) — en has no prefix so this is a no-op for en
  const stripped = pathname.replace(LOCALE_PREFIX, "");
  for (const [pattern, normalized] of ROUTE_PATTERNS) {
    if (pattern.test(stripped)) return normalized;
  }
  return stripped;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";

  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function getUserId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem("curifyUser");
    if (stored) return (JSON.parse(stored) as any)?.user_id ?? null;
  } catch {}
  return null;
}

/**
 * Path plus campaign parameters — NOT the raw query string.
 *
 * WHY. `current_page_url` was `window.location.pathname`, which drops the query
 * entirely: measured 2026-09-05, 0 of 341,209 rows in the last 30 days contained
 * a "?" and 0 contained "utm_". So no campaign has ever been attributable
 * internally. Only `referrer` worked, and a referrer cannot say which Pin, ad or
 * post a visit came from — the first Pinterest batch shipped with UTMs that the
 * database silently discarded.
 *
 * WHY AN ALLOWLIST rather than `pathname + search`. Query strings are where
 * personal data leaks into analytics — an email in a share link, a token in a
 * reset URL. Storing the whole string would put that in a table we query
 * casually. Only campaign keys are kept, so the column gains attribution without
 * gaining a liability.
 *
 * Keys are emitted in a fixed order so the same visit always produces the same
 * string, which makes GROUP BY on this column meaningful.
 */
const CAMPAIGN_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "ref",
] as const;

function pathWithCampaign(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const path = window.location.pathname;
  if (!path) return undefined;
  try {
    const src = new URLSearchParams(window.location.search);
    const kept = new URLSearchParams();
    for (const key of CAMPAIGN_PARAMS) {
      const v = src.get(key);
      if (v) kept.set(key, v);
    }
    const qs = kept.toString();
    // max_length is 1024 on the backend column; a truncated URL is worse than
    // a bare path, so drop the query rather than emit a broken one.
    const full = qs ? `${path}?${qs}` : path;
    return full.length <= 1024 ? full : path;
  } catch {
    return path;
  }
}

function buildPayload(options: TrackingOptions) {
  return {
    search_id: options.searchId,
    event_metadata: options.eventMetadata,
    content_id: options.contentId,
    content_type: options.contentType,
    action_type: options.actionType,
    view_mode: options.viewMode,
    user_id: getUserId() ?? undefined,
    session_id: getSessionId() || undefined,
    referrer:
      typeof document !== "undefined" ? document.referrer || undefined : undefined,
    current_page_url:
      typeof window !== "undefined" ? pathWithCampaign() : undefined,
    current_page_route:
      typeof window !== "undefined"
        ? options.currentPageRoute ?? normalizeRoute(window.location.pathname)
        : undefined,
  };
}

async function trackViaApiClient(payload: Record<string, unknown>) {
  try {
    await apiClient.request(TRACK_ENDPOINT, {
      method: "POST",
      body: JSON.stringify(payload),
      keepalive: true as never,
    });
  } catch {
    // tracking should never break UX
  }
}

function trackWithBeacon(payload: Record<string, unknown>) {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
    return false;
  }

  try {
    const url = `${API_BASE}${TRACK_ENDPOINT}`;
    const blob = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });
    return navigator.sendBeacon(url, blob);
  } catch {
    return false;
  }
}

/**
 * Fire-and-forget event outside a React component (auth handlers, generation
 * hooks). Same payload and endpoint as useTracking().track.
 */
export function trackEvent(options: TrackingOptions) {
  void trackInteraction(options);
}

async function trackInteraction(options: TrackingOptions) {
  if (typeof window === "undefined") return;
  const payload = buildPayload(options);
  await trackViaApiClient(payload);
}

export function useTracking() {
  const track = useCallback((options: TrackingOptions) => {
    void trackInteraction(options);
  }, []);

  const trackAction = useCallback(
    (target: TrackingTarget, actionType: ActionType) => {
      track({ ...target, actionType });
    },
    [track]
  );

  const trackOnUnload = useCallback((options: TrackingOptions) => {
    const payload = buildPayload(options);
    const ok = trackWithBeacon(payload);
    if (!ok) {
      void trackViaApiClient(payload);
    }
  }, []);

  return { track, trackAction, trackOnUnload };
}

export function useViewTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const ref = useRef<HTMLElement | null>(null);
  const tracked = useRef(false);
  const { track } = useTracking();

  useEffect(() => {
    const el = ref.current;
    if (!el || tracked.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          track({
            contentId,
            contentType,
            actionType: "view",
            viewMode,
          });

          tracked.current = true;
          observer.unobserve(el);
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [contentId, contentType, viewMode, track]);

  return ref;
}

export function useClickTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "click");
  }, [contentId, contentType, viewMode, trackAction]);
}

export function useCopyTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "copy");
  }, [contentId, contentType, viewMode, trackAction]);
}

export function useShareTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "share");
  }, [contentId, contentType, viewMode, trackAction]);
}

export function useGenerateTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "generate");
  }, [contentId, contentType, viewMode, trackAction]);
}

export function useRemixTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "remix");
  }, [contentId, contentType, viewMode, trackAction]);
}

export function useSaveTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  return useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "favorite");
  }, [contentId, contentType, viewMode, trackAction]);
}

// Once-per-session "page view" event so growth analytics can see the
// entry route + referrer + UTM for sessions that bounce without
// triggering any explicit interaction. Mounted in the public layout
// via SessionStartTracker. Bots are filtered out so they don't pollute
// real-user funnels.
const SESSION_VIEW_FLAG = "_curify_session_view_fired";
const BOT_UA_RE_TRACK = /bot|spider|crawl|slurp|screenshot/i;

// First-touch attribution: where this session ENTERED the site. Captured once
// per session (the first page that mounts SessionStartTracker, or the first
// getFirstTouch() call, whichever is earlier) and attached to contact-form
// leads, so a lead row says which landing page / campaign produced it even
// when the form was submitted three pages later.
//
// sessionStorage, not localStorage: this mirrors SESSION_KEY, so session_id on
// the lead and on user_interactions describe the same visit. Every access is
// wrapped — Safari private mode and blocked storage throw on access.
const FIRST_TOUCH_KEY = "_curify_first_touch";

export interface FirstTouch {
  /** Entry path plus whitelisted campaign params (see pathWithCampaign). */
  landing_page?: string;
  /** Whitelisted campaign params only (CAMPAIGN_PARAMS). */
  utm?: Record<string, string>;
  /** document.referrer at entry, origin + path only (query/hash dropped). */
  referrer?: string;
}

function readCampaignParams(): Record<string, string> | undefined {
  try {
    const src = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    for (const key of CAMPAIGN_PARAMS) {
      const v = src.get(key);
      if (v) out[key] = v.slice(0, 200);
    }
    return Object.keys(out).length ? out : undefined;
  } catch {
    return undefined;
  }
}

function cleanReferrer(): string | undefined {
  if (typeof document === "undefined" || !document.referrer) return undefined;
  try {
    const u = new URL(document.referrer);
    return `${u.origin}${u.pathname}`.slice(0, 500);
  } catch {
    return undefined;
  }
}

function captureFirstTouch(): FirstTouch {
  if (typeof window === "undefined") return {};
  try {
    const stored = sessionStorage.getItem(FIRST_TOUCH_KEY);
    if (stored) return JSON.parse(stored) as FirstTouch;
  } catch {}
  const touch: FirstTouch = {
    landing_page: pathWithCampaign()?.slice(0, 500),
    utm: readCampaignParams(),
    referrer: cleanReferrer(),
  };
  try {
    sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(touch));
  } catch {}
  return touch;
}

/** First-touch attribution for the current session (captures it if missing). */
export function getFirstTouch(): FirstTouch {
  try {
    return captureFirstTouch();
  } catch {
    return {};
  }
}

export function useSessionStartTracker() {
  const { track } = useTracking();
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (BOT_UA_RE_TRACK.test(navigator.userAgent || "")) return;
    captureFirstTouch();
    const shareId = readPreviewShareVisit(window.location.pathname, window.location.search);
    if (shareId && isFirstPreviewShareVisit(shareId)) {
      track({
        contentId: `browse-preview-share:landed:${shareId}`,
        contentType: "page",
        actionType: "view",
      });
    }
    if (sessionStorage.getItem(SESSION_VIEW_FLAG)) return;
    sessionStorage.setItem(SESSION_VIEW_FLAG, "1");
    track({
      contentId: window.location.pathname,
      contentType: "page",
      actionType: "view",
    });
  }, [track]);
}

export function useVideoTracking(
  contentId: string,
  contentType: ContentType,
  viewMode?: ViewMode
) {
  const { trackAction } = useTracking();

  const trackVideoClick = useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "video_click");
  }, [contentId, contentType, viewMode, trackAction]);

  const trackVideoPlay = useCallback(() => {
    trackAction({ contentId, contentType, viewMode }, "video_play");
  }, [contentId, contentType, viewMode, trackAction]);

  return { trackVideoClick, trackVideoPlay };
}