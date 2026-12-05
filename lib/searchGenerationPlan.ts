import {missingGenerationInput, GENERATION_REQUIREMENTS_VERSION} from './searchGenerationRequirements';
import {generationContract} from './searchGenerationValidation';
import {selectTemplatePreview, SEARCH_PREVIEW_VERSION} from "./searchTemplatePreview";
import { searchProviderFailure } from "./searchProviderFailure";
import {unstable_cache} from "next/cache";
import {createHash} from "node:crypto";
import {createAsyncResultCache} from "./asyncResultCache";
import {GENERATION_VALIDATION_PROMPT} from "./searchGenerationValidation";
import {TEMPLATE_DOCUMENTS_HASH, TEMPLATE_RETRIEVAL_CACHE_CONTRACT} from "./searchTemplateRetrieval";
import { hasExplicitExplanationIntent, bindGenerationQuery, structuralRejection, validateGenerationProposals, type GenerationVerdict, type RejectionCode } from "@/lib/searchGenerationValidation";
import nanoTemplates from "@/public/data/nano_templates.json";
import capabilityKb from "@/scripts/configs/template_capability_kb.json";
import { tsToSc } from "@/lib/zh_normalize";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";
import {
  rerankTemplateCandidatesForQuery,
  TEMPLATE_RERANK_CACHE_CONTRACT,
  type TemplateMatch,
} from "@/lib/searchTemplateMatch";
import { retrieveTemplateCandidatesForQuery } from "@/lib/searchTemplateRetrieval";

/** Re-exported from lib/pricing so the search plan and the generate buttons can
 *  never quote different numbers. Do not redefine the literal here. */
export const SEARCH_GENERATION_CREDITS_PER_IMAGE = IMAGE_GENERATION_CREDITS;
const MIN_CONFIDENCE = 0.6;
const MAX_DIRECTIONS = 4;

type TemplateShape = {
  id: string;
  allow_generation?: boolean;
  requires_image_upload?: boolean;
  image_input?: string;
  archetype?: "creation" | "consumption";
  og_image?: string;
  locales?: Record<
    string,
    { parameters?: Array<{ name?: string }> } | undefined
  >;
};

type CapabilityEntry = {
  template_id: string;
  title?: string;
};

export type SearchGenerationDirection = {
  kind?: "template" | "web_reference";
  input_pending?: boolean;
  preview_kind?: "matched_example" | "template_sample" | "unavailable";
  preview_example_id?: string;
  sample_subject?: string;
  requested_subject?: string;
  reference_image_url?: string;
  source_url?: string;
  prompt?: string;
  template_id: string;
  title: string;
  params: Record<string, string>;
  confidence: number;
  reason: string;
  og_image?: string;
};

export type SearchGenerationPlan = {
  source: "similarity" | "fallback" | "none" | "error";
  status?: "ready" | "needs_input" | "no_match" | "unavailable";
  diagnostics?: {
    stage: "input" | "retrieval" | "rerank" | "validation";
    reason: string;
    rejected: Array<{ template_id: string; reasons: RejectionCode[] }>;
  };
  directions: SearchGenerationDirection[];
  credits_per_image: number;
  total_credits: number;
  notice?: string;
};

export type PlannerDependencies = {
  validator: typeof validateGenerationProposals;
  candidateRetriever: (
    query: string,
  ) => Promise<Array<{ template_id: string }>>;
  targetedReranker: (
    query: string,
    candidateIds: string[],
  ) => Promise<TemplateMatch[]>;
};

const TEMPLATE_BY_ID = new Map(
  (nanoTemplates as TemplateShape[]).map((template) => [template.id, template]),
);
const CAPABILITY_BY_ID = new Map(
  (capabilityKb.templates as CapabilityEntry[]).map((entry) => [
    entry.template_id,
    entry,
  ]),
);

function normalizeQuery(value: string): string {
  return tsToSc(value.trim().toLowerCase().replace(/×/g, "x"));
}

function requiredParams(templateId: string, locale = "en"): string[] {
  const template = TEMPLATE_BY_ID.get(templateId);
  const localized =
    template?.locales?.[locale]?.parameters ??
    template?.locales?.[locale.split("-")[0]]?.parameters ??
    template?.locales?.en?.parameters ??
    Object.values(template?.locales ?? {}).find((entry) => entry?.parameters)
      ?.parameters ??
    [];
  return localized
    .map((parameter) => parameter.name)
    .filter((name): name is string => Boolean(name));
}

function isDirectlyGeneratable(templateId: string): boolean {
  const template = TEMPLATE_BY_ID.get(templateId);
  return Boolean(
    template?.allow_generation === true &&
      template.archetype !== "consumption",
  );
}

function decorateDirection(
  match: TemplateMatch,
  locale = "en",
): SearchGenerationDirection | null {
  if (!isDirectlyGeneratable(match.template_id)) return null;
  const required = requiredParams(match.template_id, locale);
  const params: Record<string, string> = {};
  for (const name of required) {
    const value = match.params[name]?.trim();
    if (!value) return null;
    params[name] = value;
  }
  const capability = CAPABILITY_BY_ID.get(match.template_id);
  return {
    template_id: match.template_id,
    input_pending: !!(TEMPLATE_BY_ID.get(match.template_id)?.requires_image_upload || TEMPLATE_BY_ID.get(match.template_id)?.image_input === "required"),
    title:
      capability?.title ||
      match.template_id.replace(/^template-/, "").replace(/-/g, " "),
    params,
    confidence: Math.max(0, Math.min(1, match.confidence)),
    reason: match.reason,
    ...selectTemplatePreview(match.template_id, params, match.og_image ?? TEMPLATE_BY_ID.get(match.template_id)?.og_image),
  };
}

function genericFallbackDirection(
  query: string,
): SearchGenerationDirection | null {
  return decorateDirection({
    template_id: "template-education",
    params: { topic: query.trim() },
    confidence: MIN_CONFIDENCE,
    reason:
      "A general visual explanation is compatible with this query.",
  });
}

async function buildUncachedSearchGenerationPlan(
  query: string,
  locale = "en",
  dependencies: PlannerDependencies = {
    candidateRetriever: (query) => retrieveTemplateCandidatesForQuery(query, { strict: true }),
    targetedReranker: (query, ids) => rerankTemplateCandidatesForQuery(query, ids, { strict: true }),
    validator: validateGenerationProposals,
  },
): Promise<SearchGenerationPlan> {
  const rejected: Array<{ template_id: string; reasons: RejectionCode[] }> = [];
  const empty = (status: "needs_input" | "no_match" | "unavailable", stage: "input" | "retrieval" | "rerank" | "validation", reason: string): SearchGenerationPlan => ({
    source: status === "unavailable" ? "error" : "none", status, directions: [],
    credits_per_image: SEARCH_GENERATION_CREDITS_PER_IMAGE, total_credits: 0,
    diagnostics: { stage, reason, rejected },
    notice: locale.toLowerCase().startsWith("zh")
      ? status === "unavailable" ? "模板推荐服务暂时不可用，尚未完成匹配。请稍后重试。"
        : status === "needs_input" ? "请补充具体任务、设计简报、回顾事件或必要的参考图片，再选择生成方案。"
        : "暂未找到符合主体和任务要求的生成方案。可以补充用途或所需格式后再试。"
      : status === "unavailable" ? "Template recommendations are temporarily unavailable; matching could not be completed. Please try again later."
        : status === "needs_input" ? "Add the intended task, design brief, review events, or required reference image before choosing a generation direction."
        : "No generation direction met the subject and task requirements. Try adding the intended use or format.",
  });
  if (query.trim().length < 2) return empty("needs_input", "input", "insufficient_query");
  let candidateIds: string[];
  try {
    candidateIds = [...new Set((await dependencies.candidateRetriever(query)).map(m => m.template_id))].slice(0, 18);
  } catch (error) { return empty("unavailable", "retrieval", searchProviderFailure(error, "retrieval_failed")); }
  const inputReasons = candidateIds.map(id => {
    const contract = generationContract({template_id:id,params:{}}, locale);
    return contract ? missingGenerationInput(query, contract.base_prompt) : null;
  }).filter(reason => reason === 'design_brief'
    ? /(?:presentation|design) board|设计展板|展示板/i.test(query)
    : reason === 'timeline_events' && /review|recap|retrospective|timeline|回顾|复盘|时间线|时间轴/i.test(query));
  let matches: TemplateMatch[];
  try { matches = candidateIds.length ? await dependencies.targetedReranker(query, candidateIds) : []; }
  catch (error) { return empty("unavailable", "rerank", searchProviderFailure(error, "rerank_failed")); }

  const proposals: SearchGenerationDirection[] = [];
  const seen = new Set<string>();
  for (const rawMatch of matches) {
    const match = {...bindGenerationQuery(rawMatch, query), input_pending: !!(TEMPLATE_BY_ID.get(rawMatch.template_id)?.requires_image_upload || TEMPLATE_BY_ID.get(rawMatch.template_id)?.image_input === "required")};
    if (seen.has(match.template_id)) continue;
    seen.add(match.template_id);
    const reason: RejectionCode | null = !candidateIds.includes(match.template_id) ? "outside_candidates"
      : !Number.isFinite(match.confidence) || match.confidence < MIN_CONFIDENCE ? "low_confidence"
      : structuralRejection(match, locale, query);
    if (reason) { rejected.push({ template_id: match.template_id, reasons: [reason] }); continue; }
    const direction = decorateDirection(match, locale);
    if (direction) proposals.push(direction);
    if (proposals.length === MAX_DIRECTIONS) break;
  }
  // Explanation fallback requires an explicitly explanatory query. A failed
  // design candidate is not evidence that the user wanted a lesson instead.
  // Educational directions can still be normally retrieved for bare subjects.
  const fallback = !proposals.some(p=>p.template_id==='template-education') && hasExplicitExplanationIntent(query)
    ? genericFallbackDirection(query) : null;
  const toValidate = [...proposals, ...(fallback ? [fallback] : [])];
  let verdicts: GenerationVerdict[];
  try { verdicts = await dependencies.validator(query, toValidate, locale); }
  catch (error) { return empty("unavailable", "validation", searchProviderFailure(error, "validation_failed")); }
  const approved = new Set<string>();
  for (const proposal of toValidate) {
    const rows = verdicts.filter(v => v.template_id === proposal.template_id);
    const verdict = rows.length === 1 ? rows[0] : undefined;
    if (!verdict || verdict.reasons.includes("invalid_verdict")) return empty("unavailable", "validation", "validation_invalid_response");
    if ((verdict.accepted && verdict.reasons.length === 0) || (proposal.input_pending && verdict.reasons.length === 1 && verdict.reasons[0] === "reference_required")) approved.add(proposal.template_id);
    else rejected.push({ template_id: proposal.template_id, reasons: verdict.reasons.length ? verdict.reasons : ["invalid_verdict"] });
  }
  let directions = proposals.filter(p => approved.has(p.template_id));
  let source: SearchGenerationPlan["source"] = "similarity";
  if (!directions.length && fallback && approved.has(fallback.template_id)) { directions = [fallback]; source = "fallback"; }
  if (!directions.length) return empty(inputReasons.length > 0 || rejected.some(r => r.reasons.length === 1 && r.reasons[0] === "reference_required") ? "needs_input" : "no_match", "validation", "no_compatible_direction");
  return {
    source, status: "ready", directions,
    credits_per_image: SEARCH_GENERATION_CREDITS_PER_IMAGE,
    total_credits: directions.filter(d=>!d.input_pending).length * SEARCH_GENERATION_CREDITS_PER_IMAGE,
    diagnostics: { stage: "validation", reason: "validated", rejected },
  };
}

// Cache only fully audited outcomes. Version includes catalog, retrieval documents,
// validator contract, and a code revision for planner/reranker behavior.
const planVersion = createHash('sha256').update(JSON.stringify(nanoTemplates))
  .update(TEMPLATE_DOCUMENTS_HASH).update(GENERATION_VALIDATION_PROMPT)
  .update(TEMPLATE_RETRIEVAL_CACHE_CONTRACT).update(TEMPLATE_RERANK_CACHE_CONTRACT)
  .update(JSON.stringify(capabilityKb)).update(String(SEARCH_GENERATION_CREDITS_PER_IMAGE)).update(SEARCH_PREVIEW_VERSION).update(GENERATION_REQUIREMENTS_VERSION).update('planner-material-v7').digest('hex');
class UnavailablePlan extends Error { constructor(public plan:SearchGenerationPlan) {super('plan_unavailable');} }
const sharedPlan = unstable_cache(async (query:string, locale:string) => {
  const plan = await buildUncachedSearchGenerationPlan(query, locale);
  if (plan.status === 'unavailable') throw new UnavailablePlan(plan);
  return plan;
}, ['validated-search-plan', planVersion], {revalidate:600});
const cachedPlan = createAsyncResultCache<SearchGenerationPlan>(600_000,128);
export async function buildSearchGenerationPlan(query:string, locale='en', dependencies?:PlannerDependencies):Promise<SearchGenerationPlan> {
  // Explicit dependency injection is deliberately uncached (tests/review tracing).
  if (dependencies) return buildUncachedSearchGenerationPlan(query, locale, dependencies);
  const q=query.trim();
  return cachedPlan(JSON.stringify([planVersion,q,locale]), async()=>{
    try {return await sharedPlan(q,locale);}
    catch(error) {
      if (error instanceof UnavailablePlan) return error.plan;
      // CLI profiling has no Next incremental cache. The full audited path
      // remains available if the shared cache infrastructure is unavailable.
      return buildUncachedSearchGenerationPlan(q,locale);
    }
  }, plan=>plan.status!=='unavailable');
}
