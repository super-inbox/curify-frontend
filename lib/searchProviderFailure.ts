/** Bounded diagnostics only: never expose provider messages, headers or user input. */
export function searchProviderFailure(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message === "reference_capacity") return "reference_capacity";
  const value = error as { code?: string; type?: string; status?: number; name?: string } | null;
  if (value?.code === "credit_balance_exhausted" || value?.code === "insufficient_quota" || value?.type === "insufficient_quota") return "provider_quota_exhausted";
  if (value?.status === 401 || value?.status === 403) return "provider_auth_failed";
  if (value?.status === 429) return "provider_rate_limited";
  if (value?.name === "APIConnectionTimeoutError" || value?.name === "TimeoutError") return "provider_timeout";
  return fallback;
}
export function isPermanentSearchProviderFailure(error: unknown): boolean {
  return ["provider_quota_exhausted", "provider_auth_failed"].includes(searchProviderFailure(error, "unknown"));
}
