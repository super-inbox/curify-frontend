import { describe, expect, it } from "vitest";
import {
  buildSemanticRetrievalRoutes,
  rankMultiRouteCandidates,
  type EmbeddedTemplate,
  type SearchIntent,
} from "../searchTemplateRetrieval";

describe("multi-route template retrieval", () => {
  it("keeps the original query and independent intent routes", () => {
    const intent: SearchIntent = {
      subject: "economics",
      goal: "explain",
      tone: ["fun"],
      routes: [
        { kind: "subject", query: "economics education" },
        { kind: "goal", query: "explain economics concepts visually" },
        { kind: "style_format", query: "playful approachable economics visual" },
      ],
    };

    expect(buildSemanticRetrievalRoutes("fun economics", intent)).toEqual([
      { kind: "original", query: "fun economics" },
      { kind: "subject", query: "economics education" },
      { kind: "goal", query: "explain economics concepts visually" },
      {
        kind: "style_format",
        query: "playful approachable economics visual",
      },
      { kind: "subject", query: "economics" },
      { kind: "goal", query: "economics; goal: explain; visual content" },
      { kind: "style_format", query: "economics; tone: fun" },
    ]);
  });

  it("expands duplicate LLM routes from structured intent fields", () => {
    const intent: SearchIntent = {
      subject: "economics",
      goal: "explain",
      tone: ["fun"],
      routes: [
        { kind: "subject", query: "fun economics" },
        { kind: "goal", query: "fun economics" },
        { kind: "style_format", query: "fun economics" },
      ],
    };

    expect(buildSemanticRetrievalRoutes("fun economics", intent)).toEqual([
      { kind: "original", query: "fun economics" },
      { kind: "subject", query: "economics" },
      {
        kind: "goal",
        query: "economics; goal: explain; visual content",
      },
      { kind: "style_format", query: "economics; tone: fun" },
    ]);
  });

  it("merges candidates from separate routes and rewards route coverage", () => {
    const templates: EmbeddedTemplate[] = [
      {
        template_id: "template-finance",
        text: "finance",
        embedding: [1, 0],
      },
      {
        template_id: "template-playful",
        text: "playful education",
        embedding: [0.8, 0.6],
      },
      {
        template_id: "template-unrelated",
        text: "unrelated",
        embedding: [0, 1],
      },
    ];
    const routes = [
      { kind: "original" as const, query: "fun economics" },
      { kind: "goal" as const, query: "economics education" },
    ];

    const candidates = rankMultiRouteCandidates(templates, routes, [
      [1, 0],
      [0.8, 0.6],
    ]);

    expect(candidates.map((candidate) => candidate.template_id)).toEqual(
      expect.arrayContaining(["template-finance", "template-playful"]),
    );
    expect(
      candidates.find(
        (candidate) => candidate.template_id === "template-finance",
      )?.matched_routes,
    ).toEqual(["original", "goal"]);
  });
});

it('retains multiple routes of one kind, including a goal with no top-level goal',()=>{
  const routes=buildSemanticRetrievalRoutes('kettlebell',{subject:'kettlebell',tone:[],routes:[
    {kind:'subject',query:'kettlebell equipment'},
    {kind:'subject',query:'kettlebell resistance training'},
    {kind:'goal',query:'illustrated reference'},
  ]});
  expect(routes.map(r=>r.query)).toEqual(expect.arrayContaining(['kettlebell equipment','kettlebell resistance training','kettlebell; illustrated reference']));
});
it('grounds a Chinese entity without changing the original task and anchors format routes',()=>{
  const routes=buildSemanticRetrievalRoutes('山地车 3D 绘图',{subject:'山地车',tone:[],artifact:'3D drawing',
    grounding:{canonical_subject:'mountain bike',category:'bicycle',ordinary_function:'off-road cycling',confidence:.95,ambiguous:false},
    capability_queries:['technical drawing'],routes:[{kind:'style_format',query:'3D drawing'}]});
  expect(routes[0]).toEqual({kind:'original',query:'山地车 3D 绘图'});
  expect(routes).toContainEqual({kind:'subject',query:'mountain bike; bicycle; off-road cycling'});
  expect(routes).toContainEqual({kind:'style_format',query:'mountain bike; 3D drawing'});
  expect(routes).toContainEqual({kind:'capability',query:'mountain bike; technical drawing'});
});
it('does not expand uncertain identity into asserted categories or workflows',()=>{
  const routes=buildSemanticRetrievalRoutes('jaguar',{subject:'jaguar',tone:[],routes:[],
    grounding:{canonical_subject:'car',category:'vehicle',confidence:.4,ambiguous:true},capability_queries:['car racing']});
  expect(routes).toEqual([{kind:'original',query:'jaguar'}]);
});
