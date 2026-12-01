import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { buildSearchGenerationPlan } from '../searchGenerationPlan';
import { retrieveTemplateCandidatesForQuery } from '../searchTemplateRetrieval';
import { rerankTemplateCandidatesForQuery } from '../searchTemplateMatch';
import { validateGenerationProposals } from '../searchGenerationValidation';

const cases = [
  ['what do polar bears eat', 'en'],
  ['mountain bike', 'en'],
  ['mountain bike 3d drawing', 'en'],
  ['太阳', 'zh'],
  ['二十四节气', 'zh'],
  ['秘鲁太阳神印蒂 人物档案', 'zh'],
  ['Jupiter structure diagram', 'en'],
  ['recommend a hairstyle for my face', 'en'],
];
const results: unknown[] = [];
describe.skipIf(process.env.RUN_SEARCH_PIPELINE_LIVE !== '1')('live full generation planner', () => {
  it.each(cases)('%s (%s)', async (query, locale) => {
    const trace: Record<string, unknown> = { query, locale, timestamp: new Date().toISOString() };
    const start = Date.now();
    const plan = await buildSearchGenerationPlan(query, locale, {
      candidateRetriever: async q => {
        const candidates = await retrieveTemplateCandidatesForQuery(q, { strict: true });
        trace.candidates = candidates;
        return candidates;
      },
      targetedReranker: async (q, ids) => {
        const matches = await rerankTemplateCandidatesForQuery(q, ids, { strict: true });
        trace.matches = matches;
        return matches;
      },
      validator: async (q, proposals, loc) => {
        const verdicts = await validateGenerationProposals(q, proposals, loc);
        trace.verdicts = verdicts;
        return verdicts;
      },
    });
    Object.assign(trace, { elapsed_ms: Date.now() - start, plan });
    results.push(trace);
    if (process.env.SEARCH_PIPELINE_OUTPUT) writeFileSync(process.env.SEARCH_PIPELINE_OUTPUT, JSON.stringify(results, null, 2));
    console.info(JSON.stringify({ query, elapsed_ms: trace.elapsed_ms, plan }));
    // Semantic outcomes are manually reviewed; this assertion only checks service availability.
    expect(plan.status).not.toBe('unavailable');
  }, 120_000);
});
