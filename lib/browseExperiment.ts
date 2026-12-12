export const experiment = "browse-v1";
export const visitorKey = "curify:browse:visitor";
export const exposureKey = experiment + ":exposed";

export function variant(visitor: string) {
  let hash = 2166136261;
  for (const char of experiment + ":" + visitor) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return hash >>> 0 < 0x80000000 ? "A" : "B";
}

export function assignVisitor() {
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
    return { visitor, arm: variant(visitor) };
  } catch {
    // Without stable storage, preserve ordinary links and exclude this browser.
    return null;
  }
}
