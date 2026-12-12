import { aslMcpRequest } from "./aslMcp";
export const mcpRequest = aslMcpRequest;
export type PackagingInput = { image_path?: string; w_mm?: number; h_mm?: number; d_mm?: number; angle?: "45" | "front" };
export type PackagingCapabilities = { available: boolean; connection_url: string; credits_per_mockup: number; max_upload_bytes: number };
export type PackagingTask = {
  draft_id?: string; project_id?: string; state: string; requirements?: PackagingInput;
  quote_id?: string; credits?: number; available_credits?: number; purchased_only?: boolean;
  expires_at?: string; credits_state?: string; next_poll_seconds?: number;
  image_url?: string; edit_url?: string; failure_reason?: string;
};
export function trackPackagingMcp(stage: string, client = "web") {
  import("./useTracking").then(({ trackEvent }) => trackEvent({
    contentId: `packaging_mcp:${client}:${stage}`, contentType: "menu_link",
    actionType: stage === "page_view" ? "view" : "click",
  })).catch(() => {});
}
