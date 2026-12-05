import { describe, expect, it, vi } from "vitest";
import { buildSearchGenerationPlan, type PlannerDependencies } from "../searchGenerationPlan";
import { bindGenerationQuery, generationContract, parseGenerationVerdicts, structuralRejection, VALIDATION_CHECKS } from "../searchGenerationValidation";
const education = { template_id: "template-education", params: { topic: "Jupiter" }, confidence: .95, reason: "fit" };
const approve: PlannerDependencies["validator"] = async (_q, ps) => ps.map(p => ({ template_id: p.template_id, accepted: true, reasons: [] }));
function deps(overrides: Partial<PlannerDependencies> = {}): PlannerDependencies {
  return { candidateRetriever: async () => [education], targetedReranker: async () => [education], validator: approve, ...overrides };
}

describe("generation readiness boundary", () => {
  it("does not display a high-confidence rerank when the task audit rejects it, including its fallback", async () => {
    const cuts = { ...education, template_id: "template-anatomy-cut-guide", params: { animal_name: "polar bear" } };
    const plan = await buildSearchGenerationPlan("what do polar bears eat", "en", deps({
      candidateRetriever: async () => [cuts], targetedReranker: async () => [cuts],
      validator: async (q, ps) => {
        expect(q).toBe("what do polar bears eat");
        expect(ps.map(p => p.template_id)).toEqual([cuts.template_id, "template-education"]);
        return ps.map(p => ({ template_id: p.template_id, accepted: false, reasons: ["task_mismatch"] }));
      },
    }));
    expect(plan).toMatchObject({ status: "no_match", source: "none", directions: [], total_credits: 0 });
    expect(plan.diagnostics?.rejected).toHaveLength(2);
  });
  it("can offer a compatible explainer only after independent approval", async () => {
    const plan = await buildSearchGenerationPlan("what do polar bears eat", "en", deps({
      candidateRetriever: async () => [],
      validator: async (q, ps) => { expect(ps[0].params.topic).toBe(q); return approve(q, ps); },
    }));
    expect(plan).toMatchObject({ source: "fallback", status: "ready" });
  });
  it("does not force an explainer for an explicit drawing task", async () => {
    const plan = await buildSearchGenerationPlan("mountain bike 3d drawing", "en", deps({
      candidateRetriever: async () => [],
      validator: async (_q, ps) => ps.map(p => ({ template_id: p.template_id, accepted: false, reasons: ["constraint_mismatch"] })),
    }));
    expect(plan.total_credits).toBe(0);
    expect(plan.directions).toEqual([]);
  });
  it.each(["retrieval", "rerank", "validation"] as const)("does not disguise %s failure as missing content", async stage => {
    const broken = async () => { throw new Error("private user data must not escape"); };
    const plan = await buildSearchGenerationPlan("Jupiter", "en", deps({ [stage === "retrieval" ? "candidateRetriever" : stage === "rerank" ? "targetedReranker" : "validator"]: broken }));
    expect(plan).toMatchObject({ source: "error", status: "unavailable", directions: [], total_credits: 0, diagnostics: { stage } });
    expect(JSON.stringify(plan)).not.toContain("private user data");
  });
  it("rejects missing or duplicate validator verdicts", async () => {
    for (const validator of [async () => [], async () => [
      { template_id: education.template_id, accepted: true, reasons: [] },
      { template_id: education.template_id, accepted: true, reasons: [] },
    ]] as PlannerDependencies["validator"][]) {
      expect((await buildSearchGenerationPlan("Jupiter", "en", deps({ validator }))).status).toBe("unavailable");
    }
  });
  it("cannot smuggle a non-candidate ID through the reranker", async () => {
    const plan = await buildSearchGenerationPlan("Jupiter", "en", deps({ targetedReranker: async () => [{ ...education, template_id: "template-solar-term", params: { solar_term: "sun" } }] }));
    expect(plan.diagnostics?.rejected).toContainEqual({ template_id: "template-solar-term", reasons: ["outside_candidates"] });
    expect(plan.directions.map(d => d.template_id)).not.toContain("template-solar-term");
  });
  it("offers a reference-dependent template only as a pending-upload direction", async () => {
    const hair = { ...education, template_id: "template-hairstyle-color-recommendation", params: {} };
    expect(structuralRejection(hair)).toBe("reference_required");
    const validator = vi.fn(approve);
    const plan = await buildSearchGenerationPlan("hairstyle balding", "en", deps({ candidateRetriever: async () => [hair], targetedReranker: async () => [hair], validator }));
    expect(plan.directions[0]).toMatchObject({template_id:hair.template_id,input_pending:true});
    expect(plan.total_credits).toBe(0);
    expect(validator.mock.calls[0][1].some(p => p.template_id === hair.template_id)).toBe(true);
  });
  it("enforces catalog slot domains without query-specific routing", () => {
    for (const value of ["sun", "二十四节气", "Spring Festival", "unknown"]) {
      expect(structuralRejection({ template_id: "template-solar-term", params: { solar_term: value } })).toBe("invalid_parameters");
    }
    for (const value of ["冬至", "Dongzhi", "Winter Solstice", "Dongzhi (Winter Solstice)"]) {
      expect(structuralRejection({ template_id: "template-solar-term", params: { solar_term: value } })).toBeNull();
    }
  });
  it("supplies the actual meat-cut prompt and typed country schema instead of marketing reasons", () => {
    expect(generationContract({ template_id: "template-anatomy-cut-guide", params: { animal_name: "polar bear" } })?.base_prompt).toContain("meat cuts");
    const c = generationContract({ template_id: "template-country-dos-and-donts-infographic", params: { country_name: "workplace culture" } });
    expect(c?.parameter_schema[0]).toMatchObject({ name: "country_name", label: "Country Name" });
    expect(c?.base_prompt).toContain("country flag");
    expect(c?.reference_image_provided).toBe(false);
  });
  it("requires five explicit true booleans, never truthy strings or incomplete model JSON", () => {
    const good = { template_id: education.template_id, ...Object.fromEntries(VALIDATION_CHECKS.map(k => [k, true])) };
    expect(parseGenerationVerdicts({ allows_general_explainer:true, verdicts: [good] }, [education])[0].accepted).toBe(true);
    for (const verdicts of [[], [good, good], [{ ...good, task_preserved: "true" }], [{ template_id: education.template_id }]]) {
      expect(parseGenerationVerdicts({ verdicts }, [education])[0]).toMatchObject({ accepted: false, reasons: ["invalid_verdict"] });
    }
    expect(parseGenerationVerdicts({ verdicts: [{ ...good, task_preserved: false }] }, [education])[0].reasons).toEqual(["task_mismatch"]);
  });
  it("counts credits only for approved directions and preserves a correct recommendation", async () => {
    const bad = { ...education, template_id: "template-solar-term", params: { solar_term: "Jupiter" } };
    const plan = await buildSearchGenerationPlan("Jupiter", "en", deps({ candidateRetriever: async () => [education, bad], targetedReranker: async () => [education, bad], validator: async (_q, ps) => ps.map(p => ({ template_id: p.template_id, accepted: p.template_id === education.template_id, reasons: p.template_id === education.template_id ? [] : ["invalid_parameters"] })) }));
    expect(plan.directions).toHaveLength(1);
    expect(plan.total_credits).toBe(plan.credits_per_image);
  });
});

it("rejects identity parameters that never enter the actual prompt", () => {
  expect(structuralRejection({ template_id: "template-custom-character-card", params: {
    gender: "Male", personality_traits: "wise", character_archetype: "Guardian", character_title: "Sun God", tags: "wise", character_name: "Inti",
  } })).toBe("invalid_parameters");
});
it("requires personal input independently of runnable generic templates", () => {
  const verdicts = parseGenerationVerdicts({ requires_personal_context: true, verdicts: [{
    template_id: education.template_id, ...Object.fromEntries(VALIDATION_CHECKS.map(k => [k, true])),
  }] }, [education]);
  expect(verdicts[0]).toMatchObject({ accepted: false, reasons: ["reference_required"] });
});

it("requires an explicitly named member for closed single-item slots", () => {
  const p = { template_id: "template-solar-term", params: { solar_term: "立春" } };
  expect(structuralRejection(p, "zh", "二十四节气")).toBe("invalid_parameters");
  expect(structuralRejection(p, "zh", "立春海报")).toBeNull();
});

it("carries explicit output modifiers into declared free-text subject slots", () => {
  const p = bindGenerationQuery({ template_id: "template-industrial-design-concept-sketch", params: { product_name: "mountain bike" } }, "mountain bike 3d drawing");
  expect(generationContract(p)?.rendered_prompt).toContain("mountain bike 3d drawing");
  const closed = { template_id: "template-solar-term", params: { solar_term: "立春" } };
  expect(bindGenerationQuery(closed, "二十四节气")).toEqual(closed);
});

describe('language-only template contracts', () => {
  const cases: Array<{template_id: string; params: Record<string, string>}> = [
    {template_id:'template-detailed-vocab-flashcard',params:{chinese_word:'哑铃'}},
    {template_id:'template-bilingual-chinese-vocabulary-word-card-poster',params:{chinese_vocab_word:'哑铃'}},
  ];
  it.each(cases)('rejects $template_id for a non-language task even if all model checks pass', proposal => {
    expect(generationContract(proposal)?.requires_explicit_language_learning).toBe(true);
    const raw={explicitly_requests_language_learning:false,verdicts:[{template_id:proposal.template_id,...Object.fromEntries(VALIDATION_CHECKS.map(c=>[c,true]))}]};
    expect(parseGenerationVerdicts(raw,[proposal])).toEqual([{template_id:proposal.template_id,accepted:false,reasons:['task_mismatch']}]);
    expect(parseGenerationVerdicts({...raw,explicitly_requests_language_learning:true},[proposal])[0].accepted).toBe(true);
  });
  it('requires explicit language intent for the reviewed vocabulary template family',async()=>{
    const {default:catalog}=await import('@/public/data/nano_templates.json');
    const ids=['template-vocabulary','template-children-english-vocab-spelling','template-cuisine-food-vocab-poster','template-group-vocab-category','template-stick-figure-vocab','template-kids-vocabulary-poster','template-cartoon-english-vocabulary-flashcards','template-multilingual-vocabulary-poster-watercolor','template-room-vocabulary-infographic','template-ielts-3-to-9-vocabulary-poster','template-english-vocabulary-upgrade','template-exam-vocabulary-two-column-list-poster','template-kids-english-phonics-sentence-flashcard'];
    for(const id of ids) expect(generationContract({template_id:id,params:{}})?.requires_explicit_language_learning,id).toBe(true);
    expect(catalog.find(t=>t.id==='template-industrial-design-concept-sketch')?.og_image).toBe('/images/nano_insp_preview/template-industrial-design-concept-sketch-futuristic-combat-humanoid-robot-prev.jpg');
  });
});

it('allows an upload step only when missing reference is the sole audit failure',async()=>{
 const hair={...education,template_id:'template-hairstyle-color-recommendation',params:{}};
 for (const reasons of [['reference_required'],['reference_required','task_mismatch']] as any[]) {
   const plan=await buildSearchGenerationPlan('my hairstyle','en',deps({candidateRetriever:async()=>[hair],targetedReranker:async()=>[hair],validator:async()=>[{template_id:hair.template_id,accepted:false,reasons}]}));
   expect(plan.directions.length).toBe(reasons.length===1?1:0);
   expect(plan.total_credits).toBe(0);
 }
});
