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
  ['hairstyle guide for oval face and fine straight hair', 'en'],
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
    expect(plan.status).not.toBe('unavailable');
    const ids = plan.directions.map(d => d.template_id);
    const params = JSON.stringify(plan.directions.map(d => d.params));
    if (query === 'recommend a hairstyle for my face') {
      expect(plan.status).toBe('needs_input');
      expect(plan.total_credits).toBe(0);
      expect(ids).toHaveLength(0);
    } else {
      expect(plan.status).toBe('ready');
      expect(ids.length).toBeGreaterThan(0);
    }
    if (query === 'what do polar bears eat') {
      expect(ids).not.toContain('template-anatomy-cut-guide');
      expect(ids).not.toContain('template-pet-safe-human-food-infographic');
    }
    if (query.startsWith('mountain bike')) {
      expect(ids).not.toContain('template-training-muscle-equipment');
      expect(params.toLowerCase()).toContain('mountain bike');
    }
    if (query === 'mountain bike 3d drawing') {
      expect(ids).toContain('template-industrial-design-concept-sketch');
      expect(ids).not.toContain('template-industrial-design-product-presentation-board');
      expect(params.toLowerCase()).toContain('3d');
    }
    if (query === '太阳') expect(ids).not.toContain('template-chinese-character-learning-poster');
    if (query === '太阳' || query === '二十四节气') expect(ids).not.toContain('template-solar-term');
    if (query === 'Jupiter structure diagram') {
      expect(ids).toContain('template-space-planet-fact-infographic');
      expect(params.toLowerCase()).toContain('jupiter');
      expect(params.toLowerCase()).toMatch(/structure|cutaway|layers/);
    }
    if (query === '秘鲁太阳神印蒂 人物档案') {
      expect(ids).not.toContain('template-custom-character-card');
      expect(ids).not.toContain('template-chinese-classic-character-mbti');
      expect(params).toMatch(/印蒂|Inti/i);
      expect(params).not.toMatch(/ink wash|tarot|塔罗|水墨/i);
    }
  }, 120_000);
});
