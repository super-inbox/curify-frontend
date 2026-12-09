export interface CaptionGap { start: number; end: number; }

export function isAslNoResult(code?: string | null): boolean {
  return code === "ASL_NEON_NO_RELIABLE_TRANSLATION" || code === "NO_SIGNING_DETECTED";
}

/** Uncaptioned time can be a pause; this is never an accuracy/ASL-detection score. */
export function aslDeliveryView(runtime?: Record<string, unknown> | null) {
  const partial = runtime?.asl_unverified === true && runtime.asl_delivery_status === "partial";
  const limit = typeof runtime?.asl_duration_seconds === "number" && Number.isFinite(runtime.asl_duration_seconds)
    ? runtime.asl_duration_seconds : 86400;
  const raw = Array.isArray(runtime?.asl_uncaptioned_intervals) ? runtime.asl_uncaptioned_intervals : [];
  const intervals: CaptionGap[] = partial ? raw.filter((g): g is CaptionGap =>
    g !== null && typeof g === "object" && typeof g.start === "number" && typeof g.end === "number" &&
    Number.isFinite(g.start) && Number.isFinite(g.end) && 0 <= g.start && g.start < g.end && g.end - g.start >= 1 && g.end <= limit
  ).map(g => ({ start: g.start, end: g.end })).sort((a, b) => a.start - b.start).slice(0, 1000) : [];
  return { partial, intervals };
}

export function captionTime(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  const remainder = (tenths % 600) / 10;
  return `${String(minutes).padStart(2, "0")}:${remainder.toFixed(remainder % 1 ? 1 : 0).padStart(remainder % 1 ? 4 : 2, "0")}`;
}
