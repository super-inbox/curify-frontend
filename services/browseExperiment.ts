import { assignVisitor, experiment, exposureKey } from "@/lib/browseExperiment";
import { getUserId, trackEvent } from "./useTracking";

// Join accepted image project IDs to the first eligible exposure, even across login.
export function trackBrowseProject(id?: string) {
  if (!id || typeof window === "undefined") return;
  try {
    const first = Number(localStorage.getItem(exposureKey));
    if (!first || Date.now() - first > 7 * 86400000) return;
    const assignment = assignVisitor(getUserId());
    if (!assignment) return;
    trackEvent({
      contentId: [experiment, assignment.arm, assignment.visitor, "project", id].join(":"),
      contentType: "menu_link",
      actionType: "click",
      viewMode: "cards",
    });
  } catch {
    /* Analytics must never interrupt generation. */
  }
}
