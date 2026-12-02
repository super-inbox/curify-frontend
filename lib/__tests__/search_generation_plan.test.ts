import { describe, expect, it } from "vitest";
import { buildSearchGenerationPlan } from "../searchGenerationPlan";
import type { PlannerDependencies } from "../searchGenerationPlan";
const approve: PlannerDependencies["validator"] = async (_q, ps) => ps.map(p => ({ template_id: p.template_id, accepted: true, reasons: [] }));
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";

describe("search generation planner", () => {
  it.each(["fun economics", "funny economics", "趣味经济学"])(
    "routes an evaluation query through the regular similarity planner: %s",
    async (query) => {
      const plan = await buildSearchGenerationPlan(query, "en", {
        validator: approve,
        candidateRetriever: async (receivedQuery) => {
          expect(receivedQuery).toBe(query);
          return [
            {
              template_id: "template-education",
            },
          ];
        },
        targetedReranker: async (receivedQuery, candidateIds) => {
          expect(receivedQuery).toBe(query);
          expect(candidateIds).toContain("template-education");
          return [
            {
              template_id: "template-education",
              params: { topic: query },
              confidence: 0.9,
              reason: "Semantic similarity match",
            },
          ];
        },
      });

      expect(plan.source).toBe("similarity");
      expect(plan.directions).toEqual([
        expect.objectContaining({
          template_id: "template-education",
          params: { topic: query },
        }),
      ]);
    },
  );

  it("uses the targeted candidate reranker for ordinary queries", async () => {
    const plan = await buildSearchGenerationPlan("beginner astronomy", "en", {
      validator: approve,
        candidateRetriever: async () => [
        {
          template_id: "template-education",
        },
      ],
      targetedReranker: async (_query, candidateIds) => {
        expect(candidateIds).toContain("template-education");
        return [
          {
            template_id: "template-education",
            params: { topic: "Beginner Astronomy" },
            confidence: 0.91,
            reason: "Educational concept map",
          },
        ];
      },
    });
    expect(plan.source).toBe("similarity");
    expect(plan.total_credits).toBe(
      plan.directions.length * IMAGE_GENERATION_CREDITS,
    );
    expect(plan.directions).toEqual([
      expect.objectContaining({
        template_id: "template-education",
        params: { topic: "Beginner Astronomy" },
      }),
    ]);
  });

  it("uses the generic fallback when the reranker omits required params", async () => {
    const plan = await buildSearchGenerationPlan("classroom chemistry", "en", {
      validator: approve,
        candidateRetriever: async () => [
        {
          template_id: "template-education",
        },
      ],
      targetedReranker: async () => [
        {
          template_id: "template-education",
          params: {},
          confidence: 0.95,
          reason: "Missing the required topic",
        },
      ],
    });
    expect(plan.directions).toEqual([
      expect.objectContaining({
        template_id: "template-education",
        params: { topic: "classroom chemistry" },
      }),
    ]);
  });

  it("uses a general visual explainer when no specialized template matches", async () => {
    const plan = await buildSearchGenerationPlan(
      "unmatched niche concept",
      "en",
      {
        validator: approve,
        candidateRetriever: async () => [],
        targetedReranker: async () => [],
      },
    );

    expect(plan.source).toBe("fallback");
    expect(plan.total_credits).toBe(
      plan.directions.length * IMAGE_GENERATION_CREDITS,
    );
    expect(plan.directions).toEqual([
      expect.objectContaining({
        template_id: "template-education",
        params: { topic: "unmatched niche concept" },
      }),
    ]);
  });

  it("explains when a query requires a reference portrait", async () => {
    const plan = await buildSearchGenerationPlan("证件照", "zh", {
      validator: approve,
        candidateRetriever: async () => {
        throw new Error("matcher should not run");
      },
      targetedReranker: async () => {
        throw new Error("reranker should not run");
      },
    });

    expect(plan.directions).toEqual([]);
    expect(plan.total_credits).toBe(0);
    expect(plan.notice).toContain("上传本人照片");
  });
});

describe('provider failures are not content gaps', () => {
  it.each(['retrieval', 'rerank', 'validation'] as const)('preserves quota failure at %s and recovers after replenishment', async stage => {
    const quota = { status: 429, code: 'credit_balance_exhausted', type: 'insufficient_quota', message: 'private provider response' };
    let failing = true;
    const dependencies: PlannerDependencies = {
      candidateRetriever: async () => {
        if (failing && stage === 'retrieval') throw quota;
        return [{template_id:'template-education'}];
      },
      targetedReranker: async () => {
        if (failing && stage === 'rerank') throw quota;
        return [{template_id:'template-education', params:{topic:'哑铃'},confidence:0.9,reason:'explain'}];
      },
      validator: async (...args) => {
        if (failing && stage === 'validation') throw quota;
        return approve(...args);
      },
    };
    const failed = await buildSearchGenerationPlan('哑铃','en',dependencies);
    expect(failed.status).toBe('unavailable');
    expect(failed.diagnostics).toMatchObject({stage,reason:'provider_quota_exhausted'});
    expect(failed.directions).toEqual([]);
    expect(JSON.stringify(failed)).not.toContain('private provider response');
    failing = false;
    expect((await buildSearchGenerationPlan('哑铃','en',dependencies)).status).toBe('ready');
  });
});

it('returns up to four validated candidates without padding or bypassing validation', async () => {
  const {default: catalog} = await import('@/public/data/nano_templates.json');
  const {structuralRejection} = await import('../searchGenerationValidation');
  const matches = catalog.map(t => ({
    template_id:t.id,
    params:Object.fromEntries((t.locales.en?.parameters ?? []).map(p => [p.name,'dumbbell'])),
    confidence:0.9, reason:'Test candidate',
  })).filter(m => !structuralRejection(m,'en','dumbbell')).slice(0,5);
  expect(matches.length).toBe(5);
  const plan = await buildSearchGenerationPlan('dumbbell','en',{
    candidateRetriever:async()=>matches,
    targetedReranker:async()=>matches,
    validator:approve,
  });
  expect(plan.directions).toHaveLength(4);
  expect(plan.total_credits).toBe(4*IMAGE_GENERATION_CREDITS);
});
