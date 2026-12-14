"use client";
import {journey,sessionId,type Attribution} from "@/lib/journey";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { projectService } from "@/services/projects";
import DesignStart from "./DesignStart";
import { initialChoice, priceFor, type DesignEntry } from "@/lib/designEntry";
import { useEffect, useRef, useState } from "react";
import { useAtom, useSetAtom } from "jotai";
import {
  userAtom,
  drawerAtom,
  modalAtom,
  topUpContextAtom,
  clientMountedAtom,
  authLoadingAtom,
} from "@/app/atoms/atoms";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowUp,
  Sparkles,
  Loader2,
  Images,
  Film,
  FolderOpen,
  Trash2,
  Bookmark,
  Menu,
  Check,
  RefreshCw,
  X,
} from "lucide-react";
import Link from "next/link";
import ReferenceImageUpload from "@/app/[locale]/_components/ReferenceImageUpload";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";
import { CDN_BASE } from "@/lib/constants";
import { confirmedTasks, type StudioDraft, type StudioTask } from "@/lib/workspaceStudio";
import type { AgentPlan } from "@/lib/agent/plan";
import { trackGenerationStage } from "@/services/generationFunnel";
import { trackEvent } from "@/services/useTracking";
import { executeStudioTask } from "@/services/workspaceStudio";
import { authService } from "@/services/auth";
import { isFatalSearchGenerationError } from "@/services/searchGenerationBatch";
import { resolveNanoIds, type ResolvedCard } from "./actions";
import type { Project } from "@/types/projects";

type Message = { id: string; role: "user" | "assistant"; text: string; tasks?: StudioTask[] };
type Session = {
  searchId?: string;
  domain?: string;
  entry?: DesignEntry;
  id: string;
  title: string;
  source: string;
  messages: Message[];
  subject?: string;
  autoStart?: boolean;
  updated: number;
};
function context(s:Session,task?:StudioTask):Attribution {
  const source=s.source.split(":")[0];
  const entry_source = source==="shortcut" || source==="workflow" || source==="gallery" ||
    source==="workspace" || source==="search" ? source : "template";
  return {entry_source,session_id:sessionId(),search_id:s.searchId,
    search_mode:s.searchId?(source==="search"?"agentic":"regular"):undefined,
    agent_session_id:s.id,workflow_domain:s.entry?.domain??s.domain,
    turn_id:task?s.messages.find(m=>m.tasks?.some(t=>t.id===task.id))?.id:undefined,
    task_id:task?.id,parent_project_id:task?.parentProjectId};
}
const uid = () => crypto.randomUUID();
const blank = (): Session => ({
  id: uid(),
  title: "New project",
  source: "workspace",
  messages: [],
  updated: Date.now(),
});
const assetUrl = (path?: string | null) =>
  !path ? "" : /^https?:/.test(path) ? path : `${CDN_BASE}/${path.replace(/^\//, "")}`;

export default function WorkspaceStudio({ locale }: { locale: string }) {
  const zh = locale.startsWith("zh");
  const text = (en: string, cn: string) => (zh ? cn : en);
  const [user, setUser] = useAtom(userAtom);
  const [checking] = useAtom(authLoadingAtom);
  const [mounted] = useAtom(clientMountedAtom);
  const setDrawer = useSetAtom(drawerAtom);
  const setModal = useSetAtom(modalAtom);
  const setTopUp = useSetAtom(topUpContextAtom);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [active, setActive] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [composer, setComposer] = useState<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<"projects" | "images" | "videos" | "saved">("projects");
  const [input, setInput] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<{ url: string; title: string; projectId?: string } | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [saved, setSaved] = useState<ResolvedCard[]>([]);
  const [libraryError, setLibraryError] = useState("");
  const [libraryLoading, setLibraryLoading] = useState(false);
  const listRef = useRef<Session[]>([]);
  const activeRef = useRef("");
  const owner = useRef("");
  const tail = useRef<HTMLDivElement>(null);
  const current = sessions.find((s) => s.id === active);
  const startedSessions=useRef(new Set<string>());
  useEffect(()=>{
    if(!current || startedSessions.current.has(current.id))return;
    startedSessions.current.add(current.id);
    journey("agent_session_started",context(current),{has_material:!!current.subject});
  },[current]);
  const userId = user?.user_id;
  const [deletion, setDeletion] = useState<{
    session: Session;
    account: string;
    includeResults: boolean;
  } | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const linkedIds = [
    ...new Set(
      deletion?.session.messages.flatMap(
        (m) => m.tasks?.flatMap((t) => (t.projectId ? [t.projectId] : [])) ?? [],
      ) ?? [],
    ),
  ];
  const commit = (next: Session[], removeId?: string) => {
    try {
      const stored = JSON.parse(localStorage.getItem(owner.current) || "[]") as Session[];
      if (Array.isArray(stored)) {
        const merged = new Map(stored.filter((s) => s.id && Array.isArray(s.messages)).map((s) => [s.id, s]));
        // Don't restore history removed from the same account in another tab.
        const known = new Set(listRef.current.map((s) => s.id));
        for (const s of next) {
          if (!merged.has(s.id) && known.has(s.id) && s.id !== activeRef.current) continue;
          if (!merged.has(s.id) || s.updated >= merged.get(s.id)!.updated) merged.set(s.id, s);
        }

        next = Array.from(merged.values()).sort((a, b) => b.updated - a.updated);
      }
    } catch {}
    if (removeId) next = next.filter((s) => s.id !== removeId);
    if (!next.length) next = [blank()];
    try {
      localStorage.setItem(owner.current, JSON.stringify(next));
    } catch {
      if (removeId) throw Error("delete-storage");
      setError(
        text(
          "Browser storage is full. Keep this page open; history may not be saved.",
          "浏览器存储空间不足，请保持页面打开，会话可能无法保存。",
        ),
      );
    }
    listRef.current = next;
    setSessions(next);
  };
  const update = (id: string, fn: (s: Session) => Session) =>
    commit(listRef.current.map((s) => (s.id === id ? { ...fn(s), updated: Date.now() } : s)));
  const patchTask = (sessionId: string, taskId: string, patch: Partial<StudioTask>) =>
    update(sessionId, (s) => ({
      ...s,
      messages: s.messages.map((m) => ({
        ...m,
        tasks: m.tasks?.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      })),
    }));
  useEffect(() => {
    if (!mounted || checking) return;
    const key = `curify-studio-v1:${userId ?? "guest"}`;
    if (owner.current === key) return;
    let history: Session[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(raw))
        history = raw
          .filter((s) => s.id && Array.isArray(s.messages))
          .map((s) => ({ ...s, autoStart: false }));
    } catch {}
    // Only carry the active anonymous draft into the account that just signed in.
    const guest = owner.current.endsWith(":guest")
      ? listRef.current.find((s) => s.id === activeRef.current)
      : undefined;
    if (guest && !history.some((s) => s.id === guest.id)) {
      history = [guest, ...history];
      try {
        localStorage.removeItem(owner.current);
      } catch {}
    }
    setDeletion(null);
    owner.current = key;
    const url = new URL(window.location.href);
    const draftId = url.searchParams.get("draft");
    if (draftId) {
      try {
        const raw = sessionStorage.getItem(`curify-studio-handoff:${draftId}`);
        if (raw) {
          const d = JSON.parse(raw) as StudioDraft;
          const s = {
            ...blank(),
            id: draftId, searchId:d.searchId, domain:d.entry?.domain,
            title: d.title,
            source: d.source,
            entry: d.entry,
            subject: d.subject,
            autoStart: d.mode === "execute" && !d.entry,
            messages: d.entry
              ? []
              : [
                  { id: uid(), role: "user" as const, text: d.title },
                  {
                    id: uid(),
                    role: "assistant" as const,
                    text: text(
                      "Your selection is ready. Starting generation with your settings.",
                      "已带入你的选择和设置，正在开始制作。",
                    ),
                    tasks: d.tasks,
                  },
                ],
          };
          history = [s, ...history];
          sessionStorage.removeItem(`curify-studio-handoff:${draftId}`);
        }
      } catch {
        setError("Could not restore the selected items. Please reopen from the source page.");
      }
      url.searchParams.delete("draft");
      url.searchParams.set("view", "studio");
      historyReplace(url);
    }
    history = history.map((s) => ({
      ...s,
      messages: s.messages.map((m) => ({
        ...m,
        tasks: m.tasks?.map((t) =>
          t.status === "running"
            ? {
                ...t,
                status: "failed" as const,
                error: text("Check project status before retrying.", "请先查看项目状态。"),
              }
            : t,
        ),
      })),
    }));
    if (!history.length) history = [blank()];
    commit(history);
    setActive(history[0].id);
    activeRef.current = history[0].id;
    setLoaded(true);
    setSelected(null);
  }, [mounted, userId, checking]);
  function historyReplace(url: URL) {
    window.history.replaceState(null, "", url.pathname + url.search);
  }
  async function refreshLibrary() {
    if (!user) {
      setProjects([]);
      setSaved([]);
      return;
    }
    setLibraryLoading(true);
    setLibraryError("");
    try {
      const account = owner.current;
      const profile = await authService.getProfile();
      if (owner.current !== account) return;
      setProjects(profile.projects || []);
      setUser(profile);
      const cards = await resolveNanoIds((profile as any).saved_content_ids || [], locale);
      if (owner.current === account) setSaved(cards);
    } catch {
      setLibraryError(text("Could not load your library. Retry.", "素材库加载失败，请重试。"));
    } finally {
      setLibraryLoading(false);
    }
  }
  useEffect(() => {
    if (!checking && loaded) void refreshLibrary();
  }, [checking, loaded, userId]);
  useEffect(() => {
    if (!current?.entry) tail.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [active, current?.messages.length]);
  const switchSession = (id: string) => {
    if (lock.current) return;
    setActive(id);
    activeRef.current = id;
    setSelected(null);
    setInput("");
    setError("");
    setMobileNav(false);
  };
  async function deleteSession() {
    if (!deletion || lock.current || deletion.account !== owner.current || checking || uploading) return;
    const { session, account, includeResults } = deletion;
    lock.current = true;
    setDeleting(true);
    try {
      if (includeResults && userId) {
        for (const id of linkedIds) {
          if (owner.current !== account) return;
          if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error("invalid project id");
          await projectService.deleteProject(id);
          if (owner.current !== account) return;
          setProjects((previous) => previous.filter((p) => p.project_id !== id));
        }
      }
      commit(
        listRef.current.filter((s) => s.id !== session.id),
        session.id,
      );
      lock.current = false;
      if (activeRef.current === session.id) {
        setUploadOpen(false);
        switchSession(listRef.current[0].id);
      }
      setDeletion(null);
    } catch {
      setDeleteError(
        text(
          "Deletion incomplete. Your conversation is still here. Please retry.",
          "删除未完成，对话已保留，请重试。",
        ),
      );
    } finally {
      lock.current = false;
      setDeleting(false);
    }
  }
  const newSession = () => {
    if (lock.current) return;
    const s = blank();
    commit([s, ...listRef.current]);
    setTab("projects");
    switchSession(s.id);
  };
  const append = (id: string, message: Message) =>
    update(id, (s) => ({ ...s, messages: [...s.messages, message] }));
  const pending =
    current?.messages.flatMap((m) => m.tasks || []).filter((t) => t.status !== "completed" && !t.projectId) ||
    [];
  const cost = priceFor(pending);
  const balance = (user?.expiring_credits || 0) + (user?.non_expiring_credits || 0);
  async function run(tasks: StudioTask[]) {
    if (lock.current || !current || uploading || !tasks.length) return;
    if (!user) {
      journey("agent_blocked",context(current,tasks[0]),{kind:"auth"});
      setDrawer("signin");
      return;
    }
    const missing = tasks.find((t) => t.requiresImage && !t.reference && !current.subject);
    if (missing) {
      journey("agent_blocked",context(current,tasks[0]),{kind:"image"});
      setError(
        text(`Upload a subject image for ${missing.title}.`, `请先为「${missing.title}」上传主体图片。`),
      );
      setUploadOpen(true);
      return;
    }
    const price = priceFor(tasks);
    if (balance < price) {
      journey("agent_blocked",context(current,tasks[0]),{kind:"credits"});
      setTopUp({ required: price, available: balance, jobLabel: current.title, surface: "workspace-studio" });
      trackEvent({
        contentId: "paywall:workspace-studio",
        contentType: "topic_capsule",
        actionType: "click",
        viewMode: "cards",
      });
      setModal("topup");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    const sid = current.id;
    const subject = current.subject;
    const account = owner.current;
    try {
      for (const task of tasks) {
        if (owner.current !== account) break;
        const origin = "studio:" + current.source.split(":")[0] + ":" + task.kind;
        const attribution=context(current,task);
        if(!task.projectId)journey("agent_task_requested",attribution,{kind:task.kind});
        if (!task.projectId) trackGenerationStage("request", origin);
        patchTask(sid, task.id, { status: "running", error: undefined });
        try {
          let projectId=task.projectId;
          const result = await executeStudioTask(task, locale, subject, (id) => {
            projectId=id;
            journey("agent_task_accepted",attribution,{project_id:id});
            patchTask(sid, task.id, { projectId: id });
          },attribution);
          if (owner.current !== account) break;
          trackGenerationStage("success", origin);
          patchTask(sid, task.id, { status: "completed", result });
          if (task.kind !== "video") setSelected({ url: result, title: task.title, projectId });
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Generation failed";
          if (owner.current !== account) break;
          journey("agent_task_failed",attribution);
          trackGenerationStage("failure", origin);
          patchTask(sid, task.id, { status: "failed", error: msg });
          if (isFatalSearchGenerationError(e)) break;
        }
      }
      void refreshLibrary();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  // Consume the handoff intent before submission; rerenders and refreshes cannot submit it twice.
  const autoGate = useRef("");
  useEffect(() => {
    if (checking || !loaded || !current?.autoStart || lock.current || uploading) return;
    if (owner.current !== `curify-studio-v1:${userId ?? "guest"}`) return;
    // Auto-submit only the latest confirmed turn, never older drafts or failed jobs.
    const tasks = confirmedTasks(current.messages);
    if (!tasks.length) {
      update(current.id, (s) => ({ ...s, autoStart: false }));
      return;
    }
    const blocked = !user
      ? "auth"
      : tasks.some((t) => t.requiresImage && !t.reference && !current.subject)
        ? "image"
        : balance < priceFor(tasks)
          ? "credits"
          : "";
    if (blocked) {
      const gate = `${current.id}:${blocked}`;
      if (autoGate.current !== gate) {
        autoGate.current = gate;
        void run(tasks);
      }
      return;
    }
    autoGate.current = "";
    update(current.id, (s) => ({ ...s, autoStart: false }));
    void run(tasks);
  }, [checking, loaded, current?.id, current?.autoStart, current?.subject, userId, balance, uploading]);
  async function send() {
    const request = input.trim();
    if (!request || !current || uploading || checking || current.autoStart || lock.current) return;
    const sid = current.id;
    setInput("");
    setError("");
    const turnId=uid();
    const turn={...context(current),turn_id:turnId,parent_project_id:selected?.projectId};
    journey("agent_message_sent",turn,{has_material:!!(selected||current.subject)});
    append(sid, { id: uid(), role: "user", text: request });
    if (current.messages.length === 0) update(sid, (s) => ({ ...s, title: request.slice(0, 70) }));
    if (!selected && /\b(product|e-?commerce)\b|商品|电商/i.test(request)) {
      const choice = initialChoice("product", request, false);
      if (choice !== undefined) {
        update(sid, (s) => ({ ...s, entry: { domain: "product", brief: request, choice } }));
        return;
      }
    }
    // A follow-up is an edit of an explicitly selected result, not a new search.
    if (selected) {
      journey("agent_followup_started",turn);
      update(sid, (s) => ({
        ...s,
        autoStart: true,
        messages: [
          ...s.messages,
          {
            id: turnId,
            role: "assistant",
            text: text("Creating a new version from the selected image.", "正在基于选中图片制作新版本。"),
            tasks: [
              {
                id: uid(),
                kind: "freeform",
                title: request,
                prompt: `Edit the provided image: ${request}\nPreserve the elements not requested to change.`,
                parentProjectId:selected.projectId,
                reference: selected.url,
                preview: selected.url,
                status: "ready",
              },
            ],
          },
        ],
      }));
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const r = await fetch("/api/design-agent/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: request, locale, hasImage: !!current.subject }),
      });
      if (!r.ok) throw Error(text("Could not plan this request. Please retry.", "暂时无法规划，请重试。"));
      const plan = (await r.json()) as AgentPlan;
      const tasks: StudioTask[] = [];
      const unsupported: string[] = [];
      for (const step of plan.steps) {
        if (step.blocked) {
          unsupported.push(step.label || step.tool_id);
          continue;
        }
        if (step.tool_id === "generate_from_template" && step.template_id) {
          const config = await fetch(
            `/api/search-material-config?id=${encodeURIComponent(step.template_id)}&locale=${locale}`,
          ).then((r) => {
            if (!r.ok) throw Error("Could not load template settings");
            return r.json();
          });
          tasks.push({
            id: uid(),
            kind: "template",
            title: step.label || step.template_id,
            templateId: step.template_id,
            params: step.params || {},
            requiresImage: config.requiresImage,
            status: "ready",
          });
        } else if (step.tool_id === "generate_freeform") {
          tasks.push({
            id: uid(),
            kind: "freeform",
            title: step.label || request,
            prompt: step.prompt || request,
            status: "ready",
          });
        } else if (step.tool_id !== "search_templates") unsupported.push(step.label || step.tool_id);
      }
      // Do not silently execute a partial workflow as a finished deliverable.
      journey("agent_plan_ready",turn,{count:tasks.length});
      append(sid, {
        id: turnId,
        role: "assistant",
        text: [
          plan.routing.clarification,
          plan.notice,
          unsupported.length
            ? text(
                `This workflow also needs: ${unsupported.join(", ")}. These steps are not connected here yet; open the existing Design Agent workflow.`,
                `此工作流还需要：${unsupported.join("、")}。这些步骤暂未接入当前工作台，可打开已有 Design Agent 继续。`,
              )
            : tasks.length
              ? text(
                  "Ready to create. Review the tasks and total credits below.",
                  "制作任务已准备好，请查看设置与总积分。",
                )
              : text(
                  "Please describe the image you want to make more specifically.",
                  "请更具体地描述想制作的图片。",
                ),
        ]
          .filter(Boolean)
          .join("\n"),
        tasks: unsupported.length ? undefined : tasks,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Planning failed");
      setInput(request);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const imageProjects = projects.filter(
    (p) => !!p.image_path || /nano_.*generation/.test(String(p.job_settings?.job_type)),
  );
  const videoProjects = projects.filter((p) => !imageProjects.includes(p));
  const chooseAsset = (url: string, title: string, projectId?:string) => {
    if (current?.entry) {
      if (current.entry.domain === "product") {
        setError(text("Upload a product photo in the form.", "请在表单上传商品照片。"));
        setMobileNav(false);
        return;
      }
      update(current.id, (s) => ({ ...s, subject: url }));
    } else setSelected({ url, title, projectId });
    setMobileNav(false);
  };
  if (!mounted || !loaded)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-purple-600" />
      </div>
    );
  return (
    <div className="fixed inset-0 top-16 z-[15] flex bg-white lg:left-[70px] lg:top-0">
      {deletion && (
        <Dialog
          open
          onClose={() => {
            if (!deleting) setDeletion(null);
          }}
          className="relative z-[150]"
        >
          <div className="fixed inset-0 bg-black/35" aria-hidden="true" />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <DialogPanel className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <DialogTitle className="break-words text-lg font-semibold">
                {text("Delete project?", "删除项目？")}
              </DialogTitle>
              <p className="break-words text-sm text-neutral-700">
                {text(
                  `This removes “${deletion.session.title}” and its conversation from this browser. This cannot be undone.`,
                  `将从此浏览器删除「${deletion.session.title}」及其对话，无法撤销。`,
                )}
              </p>
              {!!userId && linkedIds.length > 0 && (
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 accent-red-600"
                    checked={deletion.includeResults}
                    disabled={deleting}
                    onChange={(e) => setDeletion({ ...deletion, includeResults: e.target.checked })}
                  />
                  {text(
                    `Also delete linked generations from my account (${linkedIds.length})`,
                    `同时从我的账号删除关联生成记录（${linkedIds.length} 条）`,
                  )}
                </label>
              )}
              {deleteError && (
                <p role="alert" className="text-sm text-red-700">
                  {deleteError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  data-autofocus
                  disabled={deleting}
                  onClick={() => setDeletion(null)}
                  className="cursor-pointer rounded-xl border px-4 py-2 text-sm"
                >
                  {text("Cancel", "取消")}
                </button>
                <button
                  disabled={deleting || checking}
                  onClick={deleteSession}
                  className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {deleting ? text("Deleting…", "删除中…") : text("Delete", "删除")}
                </button>
              </div>
            </DialogPanel>
          </div>
        </Dialog>
      )}
      {mobileNav && (
        <button
          aria-label="Close library"
          onClick={() => setMobileNav(false)}
          className="fixed inset-0 z-20 bg-black/20 md:hidden"
        />
      )}
      <aside
        className={`${mobileNav ? "flex fixed inset-y-16 left-0 z-30 w-72 shadow-xl" : "hidden md:flex"} ${collapsed ? "md:w-14" : "md:w-72"} shrink-0 flex-col border-r border-neutral-200 bg-neutral-50 transition-[width]`}
      >
        <div className="flex h-16 items-center justify-between px-3">
          {!collapsed && <h2 className="font-semibold">Workspace</h2>}
          <button
            aria-label={collapsed ? "Expand workspace" : "Collapse workspace"}
            onClick={() => setCollapsed(!collapsed)}
            className="cursor-pointer rounded-lg p-2 hover:bg-neutral-200"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
        <button
          disabled={busy}
          onClick={newSession}
          className="mx-2 flex cursor-pointer items-center gap-2 rounded-xl border border-purple-100 bg-purple-50 p-3 text-sm font-semibold text-purple-700 disabled:opacity-50"
        >
          <Plus size={18} />
          {!collapsed && text("New project", "新建项目")}
        </button>
        <nav className="mt-4 space-y-1 px-2">
          {(
            [
              { key: "projects", label: text("Projects", "项目"), icon: FolderOpen },
              { key: "images", label: text("Images", "图片"), icon: Images },
              { key: "videos", label: text("Videos", "视频"), icon: Film },
              { key: "saved", label: text("Saved", "收藏"), icon: Bookmark },
            ] as const
          ).map((n) => (
            <button
              key={n.key}
              aria-pressed={tab === n.key}
              title={n.label}
              onClick={() => {
                setTab(n.key);
                setCollapsed(false);
              }}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${tab === n.key ? "bg-white font-semibold text-purple-700 shadow-sm" : "text-neutral-600 hover:bg-neutral-100"}`}
            >
              <n.icon size={17} />
              {!collapsed && n.label}
            </button>
          ))}
        </nav>
        {!collapsed && (
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {tab === "projects" ? (
              <div className="space-y-1">
                {sessions.length === 1 &&
                !sessions[0].messages.length &&
                !sessions[0].entry &&
                !sessions[0].subject &&
                sessions[0].source === "workspace" ? (
                  <p className="px-3 py-2 text-sm text-neutral-500">{text("No projects yet", "暂无项目")}</p>
                ) : (
                  sessions.map((s) => (
                    <div key={s.id} className="flex items-center gap-1">
                      <button
                        disabled={busy}
                        onClick={() => switchSession(s.id)}
                        className={`min-w-0 flex-1 cursor-pointer rounded-lg px-3 py-2.5 text-left text-sm ${s.id === active ? "bg-purple-100/60 text-purple-800" : "hover:bg-neutral-100"}`}
                      >
                        <span className="block truncate">{s.title}</span>
                        <span className="text-[10px] text-neutral-400">
                          {
                            s.messages.flatMap((m) => m.tasks || []).filter((t) => t.status === "completed")
                              .length
                          }{" "}
                          {text("results", "个结果")}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={text("Delete project", "删除项目") + " · " + s.title}
                        disabled={busy || uploading || checking || deleting}
                        onClick={() => {
                          setDeleteError("");
                          setDeletion({ session: s, account: owner.current, includeResults: false });
                        }}
                        className="cursor-pointer rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : !user ? (
              <button onClick={() => setDrawer("signin")} className="text-sm text-purple-700 underline">
                {text("Sign in to load your library", "登录查看素材库")}
              </button>
            ) : (
              <>
                <button
                  onClick={() => void refreshLibrary()}
                  className="mb-3 flex cursor-pointer items-center gap-1 text-xs text-neutral-500"
                >
                  <RefreshCw size={12} className={libraryLoading ? "animate-spin" : ""} />
                  {text("Refresh", "刷新")}
                </button>
                {libraryError && (
                  <p role="alert" className="mb-2 text-xs text-red-600">
                    {libraryError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {tab === "saved"
                    ? saved.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => chooseAsset(assetUrl(c.image_url), c.title)}
                          className="overflow-hidden rounded-xl border bg-white text-left"
                        >
                          <div className="relative aspect-square">
                            <CdnImage
                              src={c.preview_image_url || c.image_url}
                              alt={c.title}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <p className="truncate p-2 text-xs">{c.title}</p>
                        </button>
                      ))
                    : (tab === "images" ? imageProjects : videoProjects).map((p) =>
                        tab === "videos" ? (
                          <Link
                            key={p.project_id}
                            href={
                              p.status === "COMPLETED"
                                ? `/${locale}/project_details/${p.project_id}`
                                : `/${locale}/magic/${p.project_id}`
                            }
                            className="rounded-xl border bg-white p-3 text-xs"
                          >
                            <Film size={20} />
                            <p className="mt-2 line-clamp-2">{p.project_name}</p>
                            <p className="mt-1 text-neutral-400">{p.status}</p>
                          </Link>
                        ) : (
                          <button
                            key={p.project_id}
                            disabled={!p.image_path}
                            onClick={() => chooseAsset(assetUrl(p.image_path), p.project_name,p.project_id)}
                            className="overflow-hidden rounded-xl border bg-white text-left disabled:opacity-50"
                          >
                            <div className="relative aspect-square bg-neutral-100">
                              {p.image_path && (
                                <CdnImage
                                  src={assetUrl(p.preview_image_path || p.image_path)}
                                  alt={p.project_name}
                                  fill
                                  className="object-cover"
                                />
                              )}
                            </div>
                            <p className="truncate p-2 text-xs">{p.project_name}</p>
                          </button>
                        ),
                      )}
                </div>
                {!libraryLoading &&
                  !(tab === "saved"
                    ? saved.length
                    : tab === "images"
                      ? imageProjects.length
                      : videoProjects.length) && (
                    <p className="mt-4 text-xs text-neutral-400">{text("No items yet.", "暂无素材。")}</p>
                  )}
              </>
            )}
          </div>
        )}
        {!collapsed && (
          <div className="border-t p-3 text-[11px] text-neutral-400">
            {text(
              "Conversation history is saved in this browser. Generated projects are saved to your account.",
              "对话记录保存在此浏览器，生成项目保存到账号。",
            )}
            <Link href={`/${locale}/workspace?view=library`} className="mt-2 block text-purple-700 underline">
              {text("Open classic workspace", "打开原版素材库")}
            </Link>
          </div>
        )}
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b px-4 sm:px-6">
          <button
            aria-label="Open workspace library"
            onClick={() => setMobileNav(true)}
            className="p-2 md:hidden"
          >
            <Menu size={20} />
          </button>
          <Link href={`/${locale}/design-agent`} title="Existing multi-step workflows">
            <Sparkles size={20} className="shrink-0 text-purple-600" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold">{current?.title}</h1>
            <p className="text-[11px] text-neutral-400">{text("Design Agent", "设计助手")}</p>
          </div>
          {user ? (
            <span className="text-xs text-neutral-500">
              {balance} {text("credits", "积分")}
            </span>
          ) : (
            <button
              onClick={() => setDrawer("signin")}
              className="rounded-full bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-700"
            >
              {text("Sign in", "登录")}
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-4xl space-y-7">
            {!current?.entry && !current?.messages.length && (
              <div className="py-12 text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
                  <Sparkles size={28} />
                </div>
                <h2 className="text-2xl font-semibold">
                  {text("What would you like to create?", "今天想制作什么？")}
                </h2>
                <p className="mt-3 text-sm text-neutral-500">
                  {text(
                    "Start from a template, a saved image, or describe your idea.",
                    "从模板、收藏图片开始，或描述你的想法。",
                  )}
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {[
                    text("A Kyoto travel map for three days", "京都三日旅行地图"),
                    text("A vocabulary poster about volcanoes", "火山主题词汇海报"),
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      className="cursor-pointer rounded-xl border px-4 py-3 text-xs hover:bg-purple-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <Link
                  href={`/${locale}/design-agent`}
                  className="mt-6 inline-block text-xs text-purple-700 underline"
                >
                  {text("Open existing multi-step workflows", "打开已有多步骤工作流")}
                </Link>
              </div>
            )}
            {current?.entry && error && <p role="alert">{error}</p>}
            {current?.entry && (
              <DesignStart
                key={current.id}
                composer={composer}
                entry={current.entry}
                subject={current.subject}
                zh={zh}
                busy={busy}
                change={(entry, subject) => {
                  if(entry.choice!==current.entry?.choice)journey("agent_direction_selected",context(current),{kind:String(entry.choice)});
                  update(current.id, (s) => ({ ...s, entry, subject,domain:entry.domain }));
                }}
                submit={(task) => {
                  const turnId = uid();
                  const origin = {...context(current),turn_id:turnId,task_id:task.id};
                  journey("agent_generate_clicked",origin,{count:1,kind:task.kind,has_material:!!current.subject});
                  journey("agent_plan_ready",origin,{count:1,kind:task.kind});
                  update(current.id, (s) => ({
                    ...s,
                    title: task.title,
                    domain:s.entry?.domain,
                    entry: undefined,
                    autoStart: true,
                    messages: [
                      ...s.messages,
                      {
                        id: uid(),
                        role: "user",
                        text: [task.title, s.entry?.brief].filter(Boolean).join(" · "),
                      },
                      {
                        id: turnId,
                        role: "assistant",
                        text: text("Your task is ready.", "已准备好制作。"),
                        tasks: [task],
                      },
                    ],
                  }));
                }}
              />
            )}
            {current?.messages.map((m) => (
              <div
                onClickCapture={e=>{
                  const link=(e.target as Element).closest("a");
                  const task=m.tasks?.find(t=>t.result && t.result===link?.getAttribute("href"));
                  if(task)journey("agent_result_opened",context(current,task),{project_id:task.projectId});
                }}
                key={m.id}
                className={
                  m.role === "user" ? "ml-auto max-w-xl rounded-2xl bg-neutral-100 px-5 py-3" : "space-y-4"
                }
              >
                {m.role === "assistant" && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-purple-700">
                    <Sparkles size={15} />
                    Curify
                  </div>
                )}
                <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700">{m.text}</p>
                {m.tasks && (
                  <div className="grid grid-cols-1 gap-3">
                    {m.tasks.map((t) => (
                      <article
                        key={t.id}
                        className={`overflow-hidden rounded-2xl border border-neutral-200 bg-white ${t.result || t.preview ? "sm:grid sm:grid-cols-[36%_minmax(0,1fr)]" : ""}`}
                      >
                        {t.kind === "video" && t.result ? (
                          <video
                            controls
                            playsInline
                            src={t.result}
                            className="w-full max-h-64 self-center"
                          />
                        ) : (
                          (t.result || t.preview) && (
                            <a
                              href={t.result || t.preview}
                              aria-label={text("Open image", "打开图片") + " · " + t.title}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="relative block h-44 cursor-zoom-in overflow-hidden bg-neutral-50 sm:h-full sm:min-h-44"
                            >
                              <CdnImage
                                src={t.result || t.preview!}
                                alt={t.title}
                                fill
                                className="object-contain"
                              />
                            </a>
                          )
                        )}
                        <div className="min-w-0 break-words">
                          {" "}
                          <div className="flex items-start justify-between gap-2 p-4">
                            <h3 className="text-sm font-semibold">{t.title}</h3>
                            <span
                              className={`shrink-0 text-xs ${t.status === "failed" ? "text-red-600" : "text-purple-600"}`}
                            >
                              {t.status === "running" ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : t.status === "completed" ? (
                                <Check size={16} />
                              ) : (
                                text(t.status, t.status === "ready" ? "待制作" : "失败")
                              )}
                            </span>
                          </div>
                          {t.kind === "freeform" && t.prompt && (
                            <details className="px-4 py-3 text-xs text-neutral-600">
                              <summary className="cursor-pointer">
                                {text("Prompt & instructions", "提示词与要求")}
                              </summary>
                              <textarea
                                aria-label={`${t.title}: prompt`}
                                disabled={busy || !!t.projectId}
                                value={t.prompt}
                                onChange={(e) => patchTask(current.id, t.id, { prompt: e.target.value })}
                                rows={5}
                                className="mt-2 w-full rounded-lg border p-2"
                              />
                            </details>
                          )}
                          {t.params && (
                            <div className="space-y-2 px-4 pb-4 pt-3">
                              {Object.entries(t.params).map(([key, value]) => (
                                <label key={key} className="block text-[11px] text-neutral-500">
                                  {key.replace(/_/g, " ")}
                                  <input
                                    aria-label={`${t.title}: ${key}`}
                                    disabled={busy || !!t.projectId || t.status === "completed"}
                                    value={value}
                                    onChange={(e) =>
                                      patchTask(current.id, t.id, {
                                        params: { ...t.params, [key]: e.target.value },
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border bg-white px-2 py-1.5 text-xs text-neutral-800 disabled:bg-neutral-50"
                                  />
                                </label>
                              ))}
                            </div>
                          )}
                          {t.error && (
                            <p role="alert" className="p-3 text-xs text-red-600">
                              {t.error}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2 p-3">
                            {t.result && t.kind === "video" ? (
                              <a href={t.result} target="_blank" rel="noreferrer">
                                {text("Open video", "打开视频")}
                              </a>
                            ) : t.result ? (
                              <>
                                <button
                                  onClick={() => chooseAsset(t.result!, t.title,t.projectId)}
                                  className="cursor-pointer rounded-full bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700"
                                >
                                  {text("Use for next edit", "基于此图继续修改")}
                                </button>
                                <a
                                  href={t.result}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs"
                                >
                                  {text("Open image", "打开图片")}
                                </a>
                              </>
                            ) : t.projectId && t.status !== "running" ? (
                              <button
                                disabled={busy}
                                onClick={() => {journey("agent_generate_clicked",context(current,t),{count:1});void run([t]);}}
                                className="text-xs text-purple-700 underline"
                              >
                                {text("Check project · no new charge", "查看项目进度 · 不重复扣费")}
                              </button>
                            ) : null}
                            {t.projectId && (
                              <Link
                                className="text-xs text-neutral-400 underline"
                                href={`/${locale}/workspace?view=library`}
                              >
                                {text("In your workspace", "已存入工作区")}
                              </Link>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <p role="status" className="flex items-center gap-2 text-sm text-neutral-500">
                <Loader2 size={16} className="animate-spin" />
                {text("Working on your request…", "正在处理你的任务…")}
              </p>
            )}
            <div ref={tail} />
          </div>
        </div>
        <div className="shrink-0" ref={setComposer} />
        {!current?.entry && (
          <div className="shrink-0 border-t bg-white px-4 py-3 sm:px-8">
            <div className="mx-auto max-w-4xl">
              {error && (
                <p role="alert" className="mb-2 text-xs text-red-600">
                  {error}
                </p>
              )}
              {!busy && !!pending.length && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-neutral-500">
                    {pending.length} {text("tasks", "项任务")} · {cost}{" "}
                    {text("credits for new submissions", "积分（新提交）")}
                  </span>
                  <button
                    disabled={busy || uploading}
                    onClick={() => {if(current)journey("agent_generate_clicked",context(current,pending[0]),{count:pending.length});void run(pending);}}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Sparkles size={16} />
                    {busy
                      ? text("Creating…", "制作中…")
                      : text(`Generate · ${cost} credits`, `生成 · ${cost} 积分`)}
                  </button>
                </div>
              )}
              {selected && (
                <div className="mb-2 flex items-center gap-2 rounded-lg bg-purple-50 px-3 py-2 text-xs text-purple-700">
                  <Images size={14} />
                  <span className="truncate">
                    {text("Editing: ", "当前修改：")}
                    {selected.title}
                  </span>
                  <button
                    aria-label="Clear selected image"
                    onClick={() => setSelected(null)}
                    className="ml-auto p-1"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              {uploadOpen && (
                <div className="mb-3 max-h-44 overflow-y-auto">
                  <ReferenceImageUpload
                    label={text(
                      "Your subject (optional unless required by a template)",
                      "你的主体素材（模板要求时必填）",
                    )}
                    onChange={(url) =>
                      current && update(current.id, (s) => ({ ...s, subject: url || undefined }))
                    }
                    onUploadingChange={setUploading}
                  />
                </div>
              )}
              {current?.subject && !selected && (
                <p className="mb-2 text-xs text-purple-700">
                  {text("Your material is attached to this project.", "已添加项目素材。")}{" "}
                  <button
                    disabled={busy}
                    onClick={() => {
                      update(current.id, (s) => ({ ...s, subject: undefined }));
                      setUploadOpen(false);
                    }}
                    className="underline"
                  >
                    {text("Remove", "移除")}
                  </button>
                </p>
              )}
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
                <textarea
                  aria-label="Message Design Agent"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={
                    selected
                      ? text("Describe what to change in this image…", "描述这张图片需要怎样修改…")
                      : text("Describe what you want to make…", "描述你想制作的内容…")
                  }
                  rows={2}
                  className="w-full resize-none bg-transparent text-sm outline-none"
                />
                <div className="flex items-center justify-between">
                  <button
                    disabled={busy}
                    onClick={() => setUploadOpen(!uploadOpen)}
                    className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-200"
                  >
                    <Plus size={18} />
                    {text("Add material", "添加素材")}
                  </button>
                  <button
                    aria-label={
                      selected
                        ? text(
                            `Generate edit · ${IMAGE_GENERATION_CREDITS} credits`,
                            `生成修改 · ${IMAGE_GENERATION_CREDITS} 积分`,
                          )
                        : "Send message"
                    }
                    disabled={!input.trim() || busy || uploading || checking || current?.autoStart}
                    onClick={() => void send()}
                    className="flex cursor-pointer items-center gap-2 rounded-full bg-purple-600 px-3 py-2 text-xs text-white disabled:opacity-40"
                  >
                    {selected && `${IMAGE_GENERATION_CREDITS} ${text("credits", "积分")}`}
                    <ArrowUp size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
