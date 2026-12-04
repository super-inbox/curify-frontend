const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function aslMcpRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const response = await fetch(`${baseURL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 401 && token && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("curifyUser");
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === "string" ? error.detail : `Request failed (${response.status})`);
  }
  return response.json();
}

export type AslMcpCapabilities = {
  available: boolean;
  pilot: boolean;
  connection_url: string;
  max_duration_seconds: number;
  max_upload_bytes: number;
  credits_per_started_minute: number;
};

export type AslMcpTask = {
  draft_id?: string;
  project_id?: string;
  state: string;
  quote_id?: string;
  credits?: number;
  available_credits?: number;
  duration_seconds?: number;
  expires_at?: string;
  failure_reason?: string;
  failure_code?: string;
  review_required?: boolean;
  srt_url?: string;
  video_url?: string;
  edit_url?: string;
  segments?: { line_number: number; start: number; end: number; text: string }[];
};

export function trackAslMcp(stage: string, client = "web") {
  // Existing consent, session and bot filters are applied by the shared tracker.
  import("./useTracking").then(({ trackEvent }) => trackEvent({
    contentId: `asl_mcp:${client}:${stage}`,
    contentType: "menu_link",
    actionType: stage === "page_view" ? "view" : "click",
  })).catch(() => {});
}
