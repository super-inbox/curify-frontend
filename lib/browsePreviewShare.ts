import { SITE_URL } from "./constants";

const SHARE_SOURCE = "browse-preview";
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const IMAGE_PATH = /^(?:\/[a-z]{2,3}(?:-[a-z0-9]{2,8})*)?\/(?:nano-template\/[^/]+\/example\/[^/]+|nano-banana-pro-prompts\/[^/]+)\/?$/i;

export function createPreviewShare(href: string, id: string) {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return null;
  const url = new URL(href, SITE_URL);
  if (!IMAGE_PATH.test(url.pathname) || !UUID.test(id)) return null;
  url.pathname = url.pathname.replace(/^\/en(?=\/)/, "");
  url.search = "";
  url.hash = "";
  url.searchParams.set("utm_source", SHARE_SOURCE);
  url.searchParams.set("utm_medium", "share");
  url.searchParams.set("utm_content", id);
  return { id, url: url.href };
}

export function readPreviewShareVisit(path: string, search: string): string | null {
  if (!IMAGE_PATH.test(path)) return null;
  const params = new URLSearchParams(search);
  const id = params.get("utm_content");
  return params.get("utm_source") === SHARE_SOURCE && params.get("utm_medium") === "share" && id && UUID.test(id) ? id : null;
}

const SENT_KEY = "curify:browse-preview-shared";
const visits = new Set<string>();

export function rememberPreviewShare(id: string) {
  try {
    const previous = (localStorage.getItem(SENT_KEY) ?? "").split(",").filter(Boolean);
    localStorage.setItem(SENT_KEY, [...new Set([...previous, id])].slice(-32).join(","));
  } catch { /* Sharing still works if storage is unavailable. */ }
}

export function isFirstPreviewShareVisit(id: string): boolean {
  if (visits.has(id)) return false;
  try {
    if (localStorage.getItem(SENT_KEY)?.split(",").includes(id)) return false;
  } catch { /* Receiver attribution can still work without local storage. */ }
  visits.add(id);
  try {
    const key = `curify:browse-preview-landed:${id}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch { /* Fall back to document-level deduplication. */ }
  return true;
}
