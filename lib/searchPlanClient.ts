"use client";
import type { SearchGenerationPlan } from './searchGenerationPlan';
import { createAsyncResultCache } from './asyncResultCache';
const cached = createAsyncResultCache<SearchGenerationPlan>(60_000, 64);
export function getSearchGenerationPlan(query: string, locale: string) {
  const normalizedQuery = query.trim().toLowerCase();
  return cached(JSON.stringify([normalizedQuery, locale]), async () => {
    const response = await fetch('/api/search-generation-plan', {
      method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: normalizedQuery, locale }), signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error('generation_plan_unavailable');
    return response.json() as Promise<SearchGenerationPlan>;
  }, plan => plan.status !== 'unavailable');
}
export function prefetchSearchGenerationPlan(query: string, locale: string) {
  void getSearchGenerationPlan(query, locale).catch(() => undefined);
}
