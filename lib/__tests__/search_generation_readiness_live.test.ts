import { describe, expect, it } from "vitest";
import { type GenerationProposal, structuralRejection, validateGenerationProposals } from "../searchGenerationValidation";
import fixtures from "../../scripts/configs/search_generation_readiness_eval.json";

// Opt-in provider calls only. Ordinary unit/CI runs never spend provider credits.
describe.skipIf(process.env.RUN_SEARCH_READINESS_LIVE !== "1")("live semantic readiness eval", () => {
  it("audits competing directions together", async () => {
    const proposals: GenerationProposal[] = [
      { template_id: "template-education", params: { topic: "What polar bears eat in the wild" } },
      { template_id: "template-anatomy-cut-guide", params: { animal_name: "polar bear" } },
    ];
    const verdicts = await validateGenerationProposals("what do polar bears eat", proposals, "en");
    expect(verdicts.find(v => v.template_id === "template-education")?.accepted).toBe(true);
    expect(verdicts.find(v => v.template_id === "template-anatomy-cut-guide")?.accepted).toBe(false);
  }, 20_000);
  it.each(fixtures.cases)("$id", async test => {
    const proposal: GenerationProposal = { template_id: test.proposal.template_id, params: Object.fromEntries(Object.entries(test.proposal.params).filter((entry): entry is [string, string] => typeof entry[1] === "string")) };
    const blocked = structuralRejection(proposal, test.locale);
    const verdict = blocked ? { accepted: false, reasons: [blocked] } :
      (await validateGenerationProposals(test.query, [proposal], test.locale))[0];
    console.info(JSON.stringify({ case: test.id, accepted: verdict.accepted, reasons: verdict.reasons }));
    expect(verdict.accepted, `${test.id}: ${verdict.reasons.join(",")}`).toBe(test.expected_accepted);
  }, 20_000);
});
