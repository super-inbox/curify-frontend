"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { buildNanoH1 } from "@/lib/templateDisplayName";
import { useAtom, useSetAtom } from "jotai";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
} from "lucide-react";

import {
  drawerAtom,
  userAtom,
  modalAtom,
  topUpContextAtom,
} from "@/app/atoms/atoms";
import { getSearchGenerationPlan } from "@/lib/searchPlanClient";
import { toCdnUrl } from "@/app/[locale]/_components/CdnImage";
import { toSlug } from "@/lib/nano_pure";
import type {
  SearchGenerationDirection,
  SearchGenerationPlan,
} from "@/lib/searchGenerationPlan";
import { authService } from "@/services/auth";
import {
  runSearchGenerationBatch,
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
  const templateNames = useTranslations("nano");
  const generationText = useTranslations("searchGeneration");
  const loadingText = generationText.has("matchingTemplates") ? generationText("matchingTemplates") : EN_COPY.loading;
  const copy = useMemo(() => ({...copyForLocale(locale), loading: loadingText}), [locale, loadingText]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [retryVersion, setRetryVersion] = useState(0);
  const [plan, setPlan] = useState<SearchGenerationPlan | null>(null);
  const [items, setItems] = useState<SearchGenerationBatchItem[]>([]);
  const [isPlanning, setIsPlanning] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useAtom(userAtom);
  const setModal = useSetAtom(modalAtom);
  const setTopUpContext = useSetAtom(topUpContextAtom);
  const setDrawer = useSetAtom(drawerAtom);
  const pendingAfterAuth = useRef(false);
  const { track } = useTracking();

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    setIsPlanning(true);
    setPlan(null);
    setItems([]);
    setSelectedIds([]);
    setError(null);
    getSearchGenerationPlan(query, locale)
      .then((nextPlan) => {
        if (controller.signal.aborted) return;
        const cappedPlan = { ...nextPlan, directions: nextPlan.directions.slice(0, 4) };
        setPlan(cappedPlan);
        setItems(initialItems(cappedPlan.directions));
        setSelectedIds(cappedPlan.directions.map(direction => direction.template_id));
      })
      .catch((fetchError) => {
        if (controller.signal.aborted) return;
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
          return;
        }
        setError(copy.planningFailed);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsPlanning(false);
      });
    return () => controller.abort();
  }, [copy, locale, query, retryVersion]);

  const refreshProfile = useCallback(async () => {
    const profile = await authService.getProfile();
    setUser(profile);
    return profile;
  }, [setUser]);

  const selectedDirections = useMemo(
    () => (plan?.directions ?? []).filter(direction => selectedIds.includes(direction.template_id)),
    [plan, selectedIds],
  );
  const selectedCredits = selectedDirections.length * (plan?.credits_per_image ?? 0);

  const startGeneration = useCallback(async () => {
    if (isRunning || !plan || selectedDirections.length === 0) return;
    if (!user) {
      pendingAfterAuth.current = true;
      track({
        contentId: `auth-modal:search-generate:${query}`,
        contentType: "topic_capsule",
        actionType: "click",
      });
      setDrawer("signin");
      return;
    }

    setError(null);
    let profile;
    try {
      profile = await refreshProfile();
    } catch {
      setError(copy.generationFailed);
      return;
    }
    const available = totalCredits(profile);
    if (available < selectedCredits) {
      // Keep the inline message — this surface has room for it and the batch size
      // is worth restating — but open the modal too. Until 2026-08-30 this was
      // the only paywall on the site that stated a shortfall and then offered
      // nothing to do about it.
      setError(copy.insufficient(selectedCredits, available));
      track({
        contentId: `paywall:search-batch-generate`,
        contentType: "topic_capsule",
        actionType: "click",
      });
      setTopUpContext({
        required: selectedCredits,
        available,
        jobLabel: copy.batchJobLabel,
        surface: "search-batch-generate",
      });
      setModal("topup");
      return;
    }
    if (!window.confirm(copy.confirm(selectedDirections.length, selectedCredits))) {
      return;
    }

    track({
      contentId: `search-generate:${query}`,
      contentType: "topic_capsule",
      actionType: "click",
    });
    setItems(current => current.map(item => {
      const direction = selectedDirections.find(d => d.template_id === item.template_id);
      return direction ? initialItems([direction])[0] : item;
    }));
    setIsRunning(true);
    try {
      const finished = await runSearchGenerationBatch(selectedDirections, {
        locale,
        onUpdate: (_index, nextItem) => {
          setItems((current) =>
            current.map((item) =>
              item.template_id === nextItem.template_id ? nextItem : item,
            ),
          );
        },
      });
      if (finished.some((item) => item.status === "failed")) {
        setError(copy.generationFailed);
      }
    } catch {
      setError(copy.generationFailed);
    } finally {
      try {
        await refreshProfile();
      } catch {
        // A 401 is handled globally by apiClient; keep completed images visible.
      }
      setIsRunning(false);
    }
  }, [
    copy,
    isRunning,
    locale,
    plan,
    selectedDirections,
    selectedIds,
    selectedCredits,
    query,
    refreshProfile,
    setDrawer,
    track,
    user,
  ]);

  useEffect(() => {
    if (!user || !pendingAfterAuth.current) return;
    pendingAfterAuth.current = false;
    void startGeneration();
  }, [startGeneration, user]);

  const completedCount = items.filter(
    (item) => item.status === "completed",
  ).length;
  const activeIndex = items.filter(item => selectedIds.includes(item.template_id)).findIndex((item) => item.status === "generating");
  const knownCredits = user ? totalCredits(user) : null;
  const hasCompleted = completedCount > 0;

  if (!isPlanning && !plan?.directions.length) return null;

  return (
    <section aria-label={copy.title(query)} aria-busy={isPlanning} className="mb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-neutral-900">
              {copy.title(query)}
            </h2>
            {!isPlanning && <button
              type="button"
              disabled={
                isPlanning ||
                isRunning ||
                !plan ||
                selectedDirections.length === 0
              }
              onClick={() => void startGeneration()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunning || isPlanning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isPlanning
                ? copy.loading
                : isRunning
                  ? `${copy.generating} ${Math.max(1, activeIndex + 1)}/${selectedDirections.length}`
                  : plan?.status === "unavailable"
                    ? copy.unavailable
                    : `${user ? copy.generate : copy.signIn}${plan ? ` · ${selectedCredits}` : ""}`}
            </button>}
          </div>
          {!isPlanning && <p className="mt-1 max-w-2xl text-sm text-neutral-600">
            {copy.description}
          </p>}
        </div>
        {!isPlanning && plan && plan.directions.length > 0 && (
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

      {isPlanning ? (
        <div role="status" aria-live="polite" className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
          {copy.loading}
        </div>
      ) : plan && plan.directions.length > 0 ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {items.map((item) => {
              const titleKey = `${item.template_id}.title`;
              const displayName = buildNanoH1(templateNames.has(titleKey) ? templateNames(titleKey) : item.title, item.title);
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
                  className={`relative overflow-hidden rounded-3xl border bg-white shadow-sm ${selectedIds.includes(item.template_id) ? "border-purple-600 ring-2 ring-purple-400" : "border-neutral-200"}`}
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={toCdnUrl(preview)}
                      alt={displayName}
                      onError={event => {
                        const fallback = new URL("/template-preview-unavailable.svg", window.location.origin).href;
                        if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
                      }}
                      className={`h-full w-full object-cover transition-opacity ${
                        isBusy ? "opacity-40" : "opacity-100"
                      }`}
                    />
                    {!item.resultUrl && (
                      <span className="absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1 text-xs text-neutral-700">
                        {locale.startsWith("zh") ? "模板示例 · 非本次生成结果" : "Template sample · not generated for this query"}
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
                        ? (locale.startsWith("zh") ? "模板" : "Template")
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
                  <div className="flex items-center justify-between gap-1 px-3 py-2">
                    <label className="relative z-20 flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold text-purple-700">
                      <input type="checkbox" checked={selectedIds.includes(item.template_id)} disabled={isRunning}
                        aria-label={`${locale.startsWith("zh") ? "选择" : "Select"} ${displayName}`}
                        onChange={event => setSelectedIds(current => event.target.checked
                          ? [...current, item.template_id] : current.filter(id => id !== item.template_id))}
                        className="h-4 w-4 accent-purple-600" />
                      {plan.credits_per_image} {locale.startsWith("zh") ? "积分" : "credits"}
                    </label>
                    <Link
                      href={`/${locale}/nano-template/${toSlug(item.template_id)}?${new URLSearchParams(item.params).toString()}#reproduce`}
                      aria-label={`${copy.customize} ${displayName}`}
                      className="inline-flex items-center gap-1 rounded-full bg-purple-600 px-2 py-1.5 text-xs font-bold text-white after:absolute after:inset-0 after:z-10 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-purple-600"
                    >
                      {copy.customize}
                    </Link>
                  </div>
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
