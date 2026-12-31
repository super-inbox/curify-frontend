import { isAwaitingCredits, AwaitingCreditsError } from "@/lib/awaitingCredits";
import { ApiError, apiClient } from "./api";

import { trackBrowseProject } from "./browseExperiment";

export interface CostumeTryonRequest {
  file: File;
  gender: "male" | "female";
}

export interface CostumeTryonResponse {
  project_id?: string;
  message?: string;
}

export interface CostumeTryonStatus {
  status: string; // STARTED | COMPLETED | FAILED | ...
  result_url?: string | null;
  failure_reason?: string | null;
  failure_code?: string | null;
}

const POLL_INTERVAL_MS = 3000;
const POLL_MAX_MS = 480_000; // 8-min ceiling. On timeout the render still finishes
// server-side and the (required) email delivers it — pollResult signals "pending".
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const costumeTryonService = {
  async generate(data: CostumeTryonRequest): Promise<CostumeTryonResponse> {
    const form = new FormData();
    form.append("file", data.file);
    form.append("gender", data.gender);
    const result = await apiClient.request<CostumeTryonResponse>("/costume-tryon/generate", {
      method: "POST",
      body: form,
    });
    if (result.project_id) trackBrowseProject(result.project_id);
    return result;
  },

  async getStatus(projectId: string): Promise<CostumeTryonStatus> {
    const response = await apiClient.request<{ data: CostumeTryonStatus }>(
      `/projects/${encodeURIComponent(projectId)}/status`,
      { method: "GET" }
    );
    return response.data;
  },

  // Poll until COMPLETED (returns the signed mp4 result_url) or FAILED
  // (throws with failure_reason). Same pattern as pollNanoResult /
  // ProductVideoGenerate.poll.
  async pollResult(projectId: string): Promise<string> {
    const deadline = Date.now() + POLL_MAX_MS;
    await sleep(2000); // let the background task start
    while (Date.now() < deadline) {
      let st: CostumeTryonStatus;
      try {
        st = await this.getStatus(projectId);
      } catch (error) {
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
          throw new Error("Sign in with the account that created this video to view it in Workspace.");
        }
        await sleep(POLL_INTERVAL_MS); // transient network / 429 — retry
        continue;
      }
      if (isAwaitingCredits(st)) throw new AwaitingCreditsError(projectId);
      const s = (st.status || "").toUpperCase();
      if (s === "COMPLETED") {
        if (st.result_url) return st.result_url;
        throw new Error("Render finished but no video came back — please try again.");
      }
      if (s === "FAILED") {
        throw new Error(st.failure_reason || "Costume video generation failed. Please try again.");
      }
      await sleep(POLL_INTERVAL_MS);
    }
    // Render is still going server-side and will be EMAILED when done. Signal
    // "pending" (not a hard error) so the UI reassures instead of prompting a
    // wasteful re-generate.
    throw Object.assign(new Error("still-rendering"), { pending: true });
  },
};
