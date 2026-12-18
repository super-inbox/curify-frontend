export const experiment = "browse-v1";
export const visitorKey = "curify:browse:visitor";
export const exposureKey = experiment + ":exposed";

export const BROWSE_PREVIEW_PERCENT = 75;

export function variant(visitor: string, percent = BROWSE_PREVIEW_PERCENT) {
  let hash = 2166136261;
  for (const char of experiment + ":" + visitor) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  // Keep the original A/B bucket boundaries at 50% and expand B into adjacent buckets.
  const treatmentStart = 0x100000000 * (1 - percent / 100);
  return (hash >>> 0) < treatmentStart ? "A" : "B";
}

export function assignVisitor(userId?: string | number | null) {
  try {
    if (
      process.env.NEXT_PUBLIC_BROWSE_PREVIEW === "off" ||
      /bot|spider|crawl|slurp|screenshot/i.test(navigator.userAgent)
    )
      return null;
    let visitor = localStorage.getItem(visitorKey);
    if (!visitor) {
      visitor = crypto.randomUUID();
      localStorage.setItem(visitorKey, visitor);
    }
    if (String(userId) === "155") {
      return { visitor: `forced-${visitor}`, arm: "B" as const };
    }
    return { visitor, arm: variant(visitor) };
  } catch {
    // Without stable storage, preserve ordinary links and exclude this browser.
    return null;
  }
}
