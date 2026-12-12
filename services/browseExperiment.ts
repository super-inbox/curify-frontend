import { experiment, exposureKey, visitorKey, variant } from "@/lib/browseExperiment";
import { trackEvent } from "./useTracking";

// Join accepted image project IDs to the first eligible exposure, even across login.
export function trackBrowseProject(id?: string) {
  if (!id || typeof window === "undefined") return;
  try {
    const visitor = localStorage.getItem(visitorKey);
    const first = Number(localStorage.getItem(exposureKey));
    if (!visitor || !first || Date.now() - first > 7 * 86400000) return;
    trackEvent({
      contentId: [experiment, variant(visitor), visitor, "project", id].join(":"),
      contentType: "menu_link",
      actionType: "click",
      viewMode: "cards",
    });
  } catch {
    /* Analytics must never interrupt generation. */
  }
}
