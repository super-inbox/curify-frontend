"use client";
import {searchEvent} from "@/lib/journey";
import SearchOwnMaterial from "./SearchOwnMaterial";
import SearchMaterialBatch from "./SearchMaterialBatch";
import {consumeReferenceResponse,referenceFailureReason} from '@/lib/searchReferenceStream';
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { buildNanoH1 } from "@/lib/templateDisplayName";
import { useAtom } from "jotai";
import { useAuthContinuation } from "@/services/useAuthContinuation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
} from "lucide-react";

import {
  userAtom,
} from "@/app/atoms/atoms";
import { getSearchGenerationPlan } from "@/lib/searchPlanClient";
import { toCdnUrl } from "@/app/[locale]/_components/CdnImage";
import { toSlug } from "@/lib/nano_pure";
import type {
  SearchGenerationDirection,
  SearchGenerationPlan,
} from "@/lib/searchGenerationPlan";
import {
  type SearchGenerationBatchItem,
} from "@/services/searchGenerationBatch";
import { useTracking } from "@/services/useTracking";

type Copy = {
  title: (query: string) => string;
  description: string;
  loading: string;
  noDirections: string;
  generate: string;
  retry: string;
  unavailable: string;
  signIn: string;
  generating: string;
  creditsEach: string;
  total: string;
  available: string;
  planningFailed: string;
  generationFailed: string;
  insufficient: (needed: number, available: number) => string;
  /** Names the blocked action in the top-up modal. */
  batchJobLabel: string;
  confirm: (count: number, credits: number) => string;
  pending: string;
  completed: string;
  failed: string;
  stopped: string;
  download: string;
  customize: string;
  workspace: string;
};

const EN_COPY: Copy = {
  title: (query) => `Generate “${query}” yourself`,
  description:
    "Choose templates to generate your idea. Credits update with your selection.",
  loading: "Matching templates…",
  noDirections: "No reliable generation direction was found for this search yet.",
  generate: "Generate yourself",
  retry: "Retry recommendations",
  unavailable: "Recommendations unavailable",
  signIn: "Sign in to generate",
  generating: "Generating",
  creditsEach: "credits each",
  total: "Total",
  available: "Available",
  planningFailed: "Could not plan this generation. Please try again.",
  generationFailed: "Some images could not be generated. You can retry the batch.",
  insufficient: (needed, available) =>
    `Not enough credits. You need ${needed}, but have ${available}.`,
  batchJobLabel: "This batch",
  confirm: (count, credits) =>
    `Generate ${count} image${count === 1 ? "" : "s"} for up to ${credits} credits?`,
  pending: "Queued",
  completed: "Completed",
  failed: "Failed",
  stopped: "Stopped",
  download: "Download",
  customize: "Customize",
  workspace: "View workspace",
};

const ZH_COPY: Copy = {
  title: (query) => `生成“${query}”`,
  description: "选择模板生成你的创意，所需积分随选择实时更新。",
  loading: "正在匹配模板…",
  noDirections: "暂时没有找到足够可靠、可直接生成的视觉方向。",
  generate: "自己生成",
  retry: "重试模板推荐",
  unavailable: "模板推荐暂不可用",
  signIn: "登录后生成",
  generating: "正在生成",
  creditsEach: "积分/张",
  total: "合计",
  available: "可用",
  planningFailed: "生成方案规划失败，请重试。",
  generationFailed: "部分图片生成失败，可以重新生成本批次。",
  insufficient: (needed, available) =>
    `积分不足：需要 ${needed}，当前可用 ${available}。`,
  batchJobLabel: "本批生成",
  confirm: (count, credits) =>
    `确认生成 ${count} 张图片吗？最多消耗 ${credits} 积分。`,
  pending: "排队中",
  completed: "已完成",
  failed: "失败",
  stopped: "已停止",
  download: "下载",
  customize: "自定义",
  workspace: "查看工作区",
};

function copyForLocale(locale: string): Copy {
  return locale.toLowerCase().startsWith("zh") ? ZH_COPY : EN_COPY;
}

function totalCredits(user: unknown): number {
  const value = user as {
    non_expiring_credits?: number;
    expiring_credits?: number;
  } | null;
  return (value?.non_expiring_credits ?? 0) + (value?.expiring_credits ?? 0);
}

function initialItems(
  directions: SearchGenerationDirection[],
): SearchGenerationBatchItem[] {
  return directions.map((direction) => ({
    ...direction,
    params: { ...direction.params },
    status: "pending",
  }));
}

function statusLabel(item: SearchGenerationBatchItem, copy: Copy): string {
  if (item.status === "generating") return copy.generating;
  if (item.status === "completed") return copy.completed;
  if (item.status === "failed") return copy.failed;
  if (item.status === "stopped") return copy.stopped;
  return copy.pending;
}

export default function GenerableTemplatesSection({
  query,
  locale,
}: {
  query: string;
  locale: string;
}) {
  const [materialDirection,setMaterialDirection] = useState<SearchGenerationDirection|null>(null);
  const [batchDirections,setBatchDirections] = useState<SearchGenerationDirection[]|null>(null);
  const templateNames = useTranslations("nano");
  const generationText = useTranslations("searchGeneration");
  const loadingText = generationText.has("matchingTemplates") ? generationText("matchingTemplates") : EN_COPY.loading;
  const copy = useMemo(() => ({...copyForLocale(locale), loading: loadingText}), [locale, loadingText]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedIdsRef=useRef(selectedIds);selectedIdsRef.current=selectedIds;
  const [retryVersion, setRetryVersion] = useState(0);
  const [plan, setPlan] = useState<SearchGenerationPlan | null>(null);
  const [items, setItems] = useState<SearchGenerationBatchItem[]>([]);
  const [referenceProgress,setReferenceProgress]=useState<{stage:string;pages:number;images:number;reviewed:number;approved:number}|null>(null);
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [unavailableReferenceIds, setUnavailableReferenceIds] = useState<string[]>([]);
  const [webError, setWebError] = useState(false);
  const [isPlanning, setIsPlanning] = useState(true);
  const isRunning = items.some(item=>item.status === "generating");
  const [error, setError] = useState<string | null>(null);
  const [user] = useAtom(userAtom);
  const continueAfterSignIn = useAuthContinuation();
  const section = useRef<HTMLElement>(null);
  const viewed = useRef(false);
  useEffect(() => {
    if (!section.current || !plan?.directions.length || viewed.current || typeof IntersectionObserver==="undefined") return;
    const observer=new IntersectionObserver(entries=>{
      if(!viewed.current && entries.some(e=>e.isIntersecting)){
        viewed.current=true;
        searchEvent("search_plan_viewed",{count:plan.directions.length});
        observer.disconnect();
      }
    });
    observer.observe(section.current);
    return ()=>observer.disconnect();
  },[plan]);
  const isConfirming = !!batchDirections;
  const { track } = useTracking();

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    setMaterialDirection(null);setBatchDirections(null);
    setIsPlanning(true);
    setPlan(null);
    setItems([]);
    setSelectedIds([]);selectedIdsRef.current=[];
    setError(null);
    setUnavailableReferenceIds([]);
    setIsSearchingWeb(true);setReferenceProgress(null);
    setWebError(false);
    // Independent requests: external search must never delay internal templates.
    let templates: SearchGenerationDirection[] = [];
    let references: SearchGenerationDirection[] = [];
    let templatePlan: SearchGenerationPlan | null = null;
    const publish = () => {
      if (controller.signal.aborted) return;
      const candidates=[...templates,...references];
      // A late template/result must not evict a reference the user selected.
      const pinned=candidates.filter(d=>selectedIdsRef.current.includes(d.template_id));
      const ids=new Set([...pinned,...candidates.filter(d=>!pinned.some(p=>p.template_id===d.template_id))].slice(0,5).map(d=>d.template_id));
      const directions=candidates.filter(d=>ids.has(d.template_id));
      setPlan({...templatePlan, source: templatePlan?.source ?? "none", status: directions.length ? "ready" : templatePlan?.status,
        directions, credits_per_image: IMAGE_GENERATION_CREDITS, total_credits: directions.length * IMAGE_GENERATION_CREDITS});
      setItems(current => directions.map(d => current.find(i => i.template_id === d.template_id) ?? initialItems([d])[0]));
      // New external references are opt-in, never added to an existing selection.
      setSelectedIds(current => current.filter(id => directions.some(d => d.template_id === id)));
      return directions;
    };
    getSearchGenerationPlan(query, locale)
      .then(nextPlan => {
        if (controller.signal.aborted) return;
        templatePlan = nextPlan;
        templates = nextPlan.directions.slice(0, 4);
        const visible=publish()??[];
        searchEvent("search_plan_ready",{kind:"template",count:templates.length});
        searchEvent("search_selection_changed",{kind:"default",count:templates.filter(t=>!t.input_pending && visible.some(d=>d.template_id===t.template_id)).length});
        setSelectedIds(current => [...new Set([...current, ...templates.filter(t=>!t.input_pending).filter(t=>visible.some(d=>d.template_id===t.template_id)).map(d => d.template_id)])]);
      })
      .catch(() => {if (!controller.signal.aborted) {searchEvent("search_failed",{kind:"template"});setError(copy.planningFailed);}})
      .finally(() => {if (!controller.signal.aborted) setIsPlanning(false);});
    fetch('/api/search-web-references', {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/x-ndjson'},
      body:JSON.stringify({query,locale}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(55_000)])})
      .then(response=>consumeReferenceResponse(response,direction=>{
        if(controller.signal.aborted||references.some(d=>d.template_id===direction.template_id))return;
        references=[...references,direction];publish();
      },controller.signal,progress=>{if(!controller.signal.aborted)setReferenceProgress(progress);} ))
      .then(()=>{if(!controller.signal.aborted) searchEvent("search_plan_ready",{kind:"web",count:references.length});})
      .catch(error => {if (!controller.signal.aborted) {searchEvent("search_failed",{kind:"web",reason:referenceFailureReason(error),count:references.length});setWebError(true);}})
      .finally(() => {if (!controller.signal.aborted) setIsSearchingWeb(false);});
    return () => controller.abort();
  }, [copy, locale, query, retryVersion]);

  const selectedDirections = useMemo(
    () => (plan?.directions ?? []).filter(direction => selectedIds.includes(direction.template_id)),
    [plan, selectedIds],
  );
  const selectedCredits = selectedDirections.length * (plan?.credits_per_image ?? 0);

  const zh = locale.startsWith("zh");
  const selectionQuote = zh
    ? `${selectedDirections.length} 张 · ${selectedCredits} 积分`
    : `${selectedDirections.length} ${selectedDirections.length === 1 ? "image" : "images"} · ${selectedCredits} credits`;
  const startGeneration = useCallback(async () => {
    if (isRunning || !plan || selectedDirections.length === 0) return;
    const directions = selectedDirections.map(direction => ({ ...direction, params: { ...direction.params } }));
    const openBatch = () => {
      setBatchDirections(directions);
      track({ contentId: `search-material-batch::open::${query}`, contentType: 'nano_inspiration_reproduce_section', actionType: 'click' });
    };
    if (!user) {
      track({
        contentId: `auth-modal:search-generate:${query}`,
        contentType: "nano_inspiration_reproduce_section",
        actionType: "click",
      });
      continueAfterSignIn("search-batch", openBatch);
      return;
    }
    openBatch();
  }, [isRunning, plan, selectedDirections, user, continueAfterSignIn, track, query]);

  const completedCount = items.filter(
    (item) => item.status === "completed",
  ).length;
  const activeIndex = items.filter(item => selectedIds.includes(item.template_id)).findIndex((item) => item.status === "generating");
  const knownCredits = user ? totalCredits(user) : null;
  const hasCompleted = completedCount > 0;

  if (!isPlanning && !isSearchingWeb && !plan?.directions.length) return null;

  return (
    <section ref={section} aria-label={copy.title(query)} aria-busy={isPlanning} data-reference-state={isSearchingWeb?"loading":"settled"} className="mb-10">
      {batchDirections && <SearchMaterialBatch directions={batchDirections} query={query} locale={locale} onClose={()=>setBatchDirections(null)} />}
      {materialDirection && <SearchOwnMaterial key={materialDirection.template_id} direction={materialDirection} query={query} locale={locale} onClose={()=>setMaterialDirection(null)} />}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-neutral-900">
              {copy.title(query)}
            </h2>
            {(!isPlanning || items.length > 0) && <button
              type="button"
              disabled={
                isRunning || isConfirming ||
                !plan ||
                selectedDirections.length === 0
              }
              onClick={() => {searchEvent("search_generate_clicked",{count:selectedDirections.length});void startGeneration();}}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isRunning
                  ? `${copy.generating} ${Math.max(1, activeIndex + 1)}/${selectedDirections.length}`
                  : plan?.status === "unavailable"
                    ? copy.unavailable
                    : `${user ? copy.generate : copy.signIn}${plan ? ` · ${selectionQuote}` : ""}`}
            </button>}
          </div>
          {(!isPlanning || items.length > 0) && <p className="mt-1 max-w-2xl text-sm text-neutral-600">
            {items.some(item => item.kind === "web_reference") ? (locale.startsWith("zh") ? "每个勾选项单独生成一张图，按张计费。" : "Each selected template or web reference creates a separate image.") : copy.description}
          </p>}
        </div>
        {plan && plan.directions.length > 0 && (
          <div className="shrink-0 rounded-xl border border-purple-100 bg-white/90 px-3 py-2 text-xs text-neutral-600">
            <div>
              {plan.credits_per_image} {copy.creditsEach}
            </div>
            <div aria-live="polite" className="font-bold text-neutral-900">
              {copy.total}: {selectedCredits}
              {knownCredits !== null ? ` · ${copy.available}: ${knownCredits}` : ""}
            </div>
          </div>
        )}
      </div>

      {isSearchingWeb && <p role="status" className="mt-3 text-sm text-neutral-500">{referenceProgress ? generationText(referenceProgress.stage==='searching'?'searchingReferences':referenceProgress.stage==='fetching'?'readingReferences':'reviewingReferences') : (locale.startsWith('zh') ? '正在查找网上参考…' : 'Finding web references…')}{referenceProgress&&referenceProgress.stage!=='searching'&&<span className="ml-2">{generationText('referenceProgress',{pages:referenceProgress.pages,images:referenceProgress.images,approved:referenceProgress.approved})}</span>}</p>}

      {isPlanning && items.length > 0 && <p role="status" className="mt-3 text-sm text-neutral-500">{copy.loading}</p>}
      {isPlanning && !items.length ? (
        <div role="status" aria-live="polite" className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
          {copy.loading}
        </div>
      ) : plan && plan.directions.length > 0 ? (
        <>
          <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {items.map((item,index) => {
              const showBatch = selectedDirections.length > 1 && selectedIds.includes(item.template_id);
              const position={rank:index+1,result_id:item.template_id};
              const titleKey = `${item.template_id}.title`;
              const displayName = item.kind === "web_reference" ? item.title : buildNanoH1(templateNames.has(titleKey) ? templateNames(titleKey) : item.title, item.title);
              const preview =
                item.resultUrl ??
                item.og_image ??
                "/images/default-prompt-image.jpg";
              const isBusy = item.status === "generating";
              const isFailed =
                item.status === "failed" || item.status === "stopped";
              return (
                <article
                  key={item.template_id}
                  className={`relative w-full max-w-[360px] overflow-hidden rounded-3xl border bg-white shadow-sm ${selectedIds.includes(item.template_id) ? "border-purple-600 ring-2 ring-purple-400" : "border-neutral-200"}`}
                >
                  <div className="relative aspect-[15/17] sm:aspect-auto sm:h-[22vw] sm:max-h-[340px] overflow-hidden bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {item.preview_kind === 'unavailable' && !item.resultUrl ? <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-neutral-600">
                      <Sparkles className="h-8 w-8 text-purple-500" />
                      <p className="font-semibold">{locale.startsWith('zh') ? '暂无模板样例' : 'No template sample yet'}</p>
                      <p className="text-xs">{locale.startsWith('zh') ? '可按以下需求生成，尚无样例图供预览。' : 'This template can generate your request; a sample image is not available yet.'}</p>
                    </div> : <img
                      src={item.kind === "web_reference" && !item.resultUrl ? preview : toCdnUrl(preview)}
                      alt={displayName}
                      onError={event => {
                        const fallback = new URL("/template-preview-unavailable.svg", window.location.origin).href;
                        if (event.currentTarget.src !== fallback) {
                          event.currentTarget.src = fallback;
                          if (item.kind === 'web_reference') {
                            setUnavailableReferenceIds(current => [...new Set([...current,item.template_id])]);
                            setSelectedIds(current => current.filter(id => id !== item.template_id));
                          }
                        }
                      }}
                      className={`h-full w-full object-contain transition-opacity ${
                        isBusy ? "opacity-40" : "opacity-100"
                      }`}
                    />}
                    {!item.resultUrl && item.preview_kind !== "unavailable" && (
                      <span className="absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1 text-xs text-neutral-700">
                        {item.kind === "web_reference" ? (locale.startsWith("zh") ? "网上参考 · 非生成结果" : "Web reference · not a generated result") : (locale.startsWith("zh") ? `模板样例${item.sample_subject ? `：${item.sample_subject}` : ""} · 非本次生成结果` : `Template sample${item.sample_subject ? `: ${item.sample_subject}` : ""} · not generated for this query`)}
                      </span>
                    )}
                    {isBusy && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm font-semibold text-purple-700">
                        <Loader2 className="h-7 w-7 animate-spin" />
                        {copy.generating}
                      </div>
                    )}
                    <span
                      className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                        item.status === "completed"
                          ? "bg-emerald-600 text-white"
                          : isFailed
                            ? "bg-red-600 text-white"
                            : "bg-white/90 text-neutral-700"
                      }`}
                    >
                      {item.status === "completed" && (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {isFailed && <AlertCircle className="h-3 w-3" />}
                      {item.status === "pending" && !isRunning
                        ? (item.kind === "web_reference" ? (locale.startsWith("zh") ? "网上参考" : "Web reference") : (locale.startsWith("zh") ? "模板" : "Template"))
                        : statusLabel(item, copy)}
                    </span>
                    {item.resultUrl && (
                      <a
                        href={item.resultUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={copy.download}
                        className="absolute right-2 top-2 z-20 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white transition hover:bg-black/80"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                  <h3 className="px-3 pt-2 text-sm font-bold text-neutral-900 line-clamp-2" title={`${displayName} — ${item.reason}`}>
                    {displayName}
                  </h3>
                  {item.kind !== 'web_reference' && item.requested_subject && <p className="px-3 pt-1 text-xs text-neutral-600 line-clamp-2" title={item.requested_subject}>
                    {locale.startsWith('zh') ? '生成需求：' : 'Your request: '}{item.requested_subject}
                  </p>}
                  <div className="flex items-center justify-between gap-1 px-3 py-2">
                    <label className="relative z-20 flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold text-purple-700">
                      <input type="checkbox" checked={selectedIds.includes(item.template_id)} disabled={isRunning || isConfirming || unavailableReferenceIds.includes(item.template_id)}
                        aria-label={`${locale.startsWith("zh") ? "选择" : "Select"} ${displayName}`}
                        onChange={event => {
                          searchEvent("search_selection_changed",{...position,kind:event.target.checked?"select":"deselect"});
                          if (event.target.checked) track({contentId:`search-result:${item.kind === 'web_reference' ? 'web' : 'template'}:select:${item.template_id}`, contentType:'nano_inspiration_reproduce_section', actionType:'click'});
                          setSelectedIds(current => event.target.checked ? [...current, item.template_id] : current.filter(id => id !== item.template_id));
                        }}
                        className="h-4 w-4 accent-purple-600" />
                      {item.input_pending ? (locale.startsWith("zh") ? "需上传图片" : "Image required") : `${plan.credits_per_image} ${locale.startsWith("zh") ? "积分" : "credits"}`}
                    </label>
                    {item.kind !== "web_reference" && <Link
                      href={`/${locale}/nano-template/${toSlug(item.template_id)}?${new URLSearchParams(item.params).toString()}#reproduce`}
                      aria-label={`${copy.customize} ${displayName}`}
                      onClick={()=>{searchEvent("search_customize_opened",{...position,kind:"template"});return track({contentId:`search-result:template:open:${item.template_id}`,contentType:'nano_inspiration_reproduce_section',actionType:'click'})}}
                      className="after:absolute after:inset-0 after:z-10 cursor-pointer inline-flex items-center gap-1 rounded-full bg-purple-600 px-2 py-1.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-purple-600"
                    >
                      {copy.customize}
                    </Link>}
                  </div>
                  {item.kind === "web_reference" && <div className="space-y-1 px-3 pb-3">
                    {showBatch && <button type="button"
                      disabled={isRunning || isConfirming}
                      className="w-full cursor-pointer rounded-xl bg-purple-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      onClick={() => {
                        searchEvent("search_generate_clicked", {count:selectedDirections.length});
                        void startGeneration();
                      }}>
                      {zh ? "查看已选" : "Review selected"} · {selectionQuote}
                    </button>}
                    <button type="button" disabled={isRunning || isConfirming || unavailableReferenceIds.includes(item.template_id)}
                    onClick={()=>{searchEvent("search_customize_opened",{...position,kind:"web"});track({contentId:`search-result:web:open:${item.template_id}`,contentType:'nano_inspiration_reproduce_section',actionType:'click'});setMaterialDirection({...item,title:displayName});}}
                    className="w-full cursor-pointer rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50">
                    {zh ? "仅用此参考图" : "Use this reference only"} · {plan.credits_per_image} {zh ? "积分" : "credits"} →
                  </button></div>}
                  {unavailableReferenceIds.includes(item.template_id) && <p className="px-3 pb-2 text-xs text-neutral-500">{locale.startsWith('zh') ? '参考图暂不可用，请刷新搜索后重试。' : 'Reference unavailable. Refresh search to retry.'}</p>}
                  {item.error && <p className="px-3 pb-2 text-xs text-red-600" role="status">{item.error}</p>}

                </article>
              );
            })}
          </div>

          {(hasCompleted || isRunning) && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              {hasCompleted && (
                <Link
                  href={`/${locale}/workspace`}
                  className="inline-flex items-center justify-center gap-1 text-sm font-semibold text-purple-700 hover:text-purple-900"
                >
                  {copy.workspace} <ExternalLink className="h-4 w-4" />
                </Link>
              )}
              {isRunning && (
                <span className="text-xs text-neutral-500">
                  {completedCount}/{items.length} {copy.completed.toLowerCase()}
                </span>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="mt-6 text-sm text-neutral-500">
          {plan?.notice || (error ? copy.planningFailed : copy.noDirections)}
        </p>
      )}

      {!isPlanning && !isRunning && (plan?.status === "unavailable" || (!plan && error)) && (
        <button type="button" onClick={() => setRetryVersion(value => value + 1)}
          className="mt-3 rounded-lg border border-purple-300 px-3 py-2 text-sm text-purple-700">
          {copy.retry}
        </button>
      )}
      {!isSearchingWeb && !webError && items.length > 0 && !items.some(item=>item.kind==='web_reference') && <p className="mt-3 text-sm text-neutral-500">{locale.startsWith('zh') ? '本次未找到可用的网上参考图。可能是来源无法访问，或图片未通过相关性审核；已有模板仍可使用。' : 'No usable web references were found for this search. Sources may be inaccessible or images may not pass relevance review. You can still use the templates.'}</p>}
      {webError && <p role="status" className="mt-3 text-sm text-neutral-500">{locale.startsWith('zh') ? '网上参考暂不可用，仍可使用已有模板。' : 'Web references are unavailable. You can still use the templates.'}</p>}
      {error && (
        <p
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="status"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </section>
  );
}
