"use client";

import { useEffect, useState, useCallback } from "react";
import { useLocale } from "next-intl";
import { useAtomValue, useSetAtom } from "jotai";
import { drawerAtom, userAtom, modalAtom, topUpContextAtom } from "@/app/atoms/atoms";
import { aslMcpRequest, AslMcpTask, trackAslMcp } from "@/services/aslMcp";

export default function McpTask({ draftId }: { draftId: string }) {
  const zh = useLocale() === "zh";
  const user = useAtomValue(userAtom);
  const showLogin = useSetAtom(drawerAtom);
  const setModal = useSetAtom(modalAtom);
  const setTopUp = useSetAtom(topUpContextAtom);
  const [task, setTask] = useState<AslMcpTask | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const path = `/asl-mcp/drafts/${encodeURIComponent(draftId)}`;

  const refresh = useCallback(async () => {
    const current = await aslMcpRequest<AslMcpTask>(path);
    setConfirmed(false);
    setTask(current.project_id ? await aslMcpRequest<AslMcpTask>(`/asl-mcp/jobs/${current.project_id}`) : current);
  }, [path]);

  useEffect(() => {
    const loggedIn = Boolean(localStorage.getItem("access_token"));
    setSignedIn(loggedIn);
    if (loggedIn) refresh().catch((error: Error) => setMessage(error.message));
  }, [user, refresh]);

  useEffect(() => {
    const onFocus = () => {
      if (localStorage.getItem("access_token")) refresh().catch((error: Error) => setMessage(error.message));
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    if (!task?.project_id || ["COMPLETED", "APPROVED", "FAILED"].includes(task.state)) return;
    const timer = setTimeout(() => refresh().catch((error: Error) => setMessage(error.message)), 10000);
    return () => clearTimeout(timer);
  }, [task, refresh]);

  async function upload(file: File) {
    if (file.size > 100 * 1024 * 1024) {
      setMessage(zh ? "请选择 100 MB 以内的视频。" : "Choose a video under 100 MB."); return;
    }
    setBusy(true); setMessage("");
    try {
      trackAslMcp("upload_start");
      const form = new FormData();
      form.append("video_file", file);
      const uploaded = await aslMcpRequest<{ status_code: number; message: string; data?: { video_id: string } }>("/asl-mcp/upload", { method: "POST", body: form });
      if (!uploaded.data?.video_id || uploaded.status_code !== 200) throw new Error(uploaded.message || "Upload failed");
      sessionStorage.setItem(`asl-mcp-upload:${draftId}`, uploaded.data.video_id);
      await attachUploaded(uploaded.data.video_id);
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }

  async function attachUploaded(videoId: string) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const status = await aslMcpRequest<{ state: string }>(`/asl-mcp/uploads/${videoId}`);
      if (status.state === "FAILED") throw new Error(zh ? "视频预处理失败，请重新上传。" : "Video processing failed. Upload again.");
      if (status.state === "READY") {
        setTask(await aslMcpRequest<AslMcpTask>(path + "/video", { method: "POST", body: JSON.stringify({ video_id: videoId }) }));
        sessionStorage.removeItem(`asl-mcp-upload:${draftId}`);
        return;
      }
      setMessage(zh ? "正在读取视频时长…" : "Reading the video's duration…");
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    throw new Error(zh ? "视频还在预处理中，请稍后点击继续。" : "The video is still processing. Select Continue shortly.");
  }

  async function continueUpload() {
    const videoId = sessionStorage.getItem(`asl-mcp-upload:${draftId}`);
    setBusy(true);
    try { if (videoId) await attachUploaded(videoId); else await refresh(); }
    catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!task?.quote_id || !confirmed) return;
    setBusy(true); setMessage("");
    trackAslMcp("confirm_click");
    try {
      await aslMcpRequest(path + "/confirm", { method: "POST", body: JSON.stringify({ quote_id: task.quote_id }) });
      setConfirmed(false);
      await refresh();
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-20 text-[var(--c1)]">
      <h1 className="mb-5 text-3xl font-semibold">{zh ? "ASL 视频翻译" : "ASL video translation"}</h1>
      <p className="mb-6 leading-relaxed">{zh ? "上传手脸清晰可见的视频，确认费用后生成英文草稿、SRT 和带字幕视频。AI 译文需要对照手语审阅。视频会提交给 Google 模型服务处理。"
        : "Upload a video with the signer's hands and face visible. Confirm the cost to create an English draft, SRT and captioned video. Review AI output against the signing. Video is processed by Google's model service."}</p>
      {!signedIn ? <button onClick={() => showLogin("signin")} className="rounded-lg border px-5 py-3">{zh ? "登录 Curify" : "Sign in to Curify"}</button> : (
        <>
          {!task?.project_id && (
            <div className="mb-6 rounded-xl border border-black/10 p-5">
              <label className="block font-medium" htmlFor="asl-mcp-video">{zh ? "选择 ASL 视频（最多 5 分钟、100 MB）" : "Choose an ASL video (up to 5 minutes, 100 MB)"}</label>
              <input id="asl-mcp-video" type="file" accept="video/*" disabled={busy || task?.state === "awaiting_confirmation"} className="mt-4 block w-full text-sm"
                onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }} />
              <button disabled={busy} onClick={continueUpload} className="mt-4 underline disabled:opacity-50">{zh ? "继续 / 刷新报价" : "Continue / refresh quote"}</button>
            </div>
          )}
          {task?.quote_id && !task.project_id && (
            <section className="mb-6 rounded-xl border border-black/10 p-5">
              <h2 className="mb-3 text-xl font-semibold">{zh ? "确认本次费用" : "Review this quote"}</h2>
              <p>{Math.ceil(task.duration_seconds || 0)} {zh ? "秒" : "seconds"} · {task.credits} credits</p>
              <p className="mt-2 text-sm">{zh ? "可用余额" : "Available balance"} · {task.available_credits} credits</p>
              <p className="mt-2 text-sm">{zh ? "报价到期时间" : "Quote expires"} · {task.expires_at && new Date(task.expires_at).toLocaleString()}</p>
              <label className="my-5 flex items-start gap-3">
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1" />
                <span>{zh ? "我同意本次费用，并确认可以提交此视频处理。" : "I approve this cost and confirm I can submit this video for processing."}</span>
              </label>
              <button disabled={busy || !confirmed || (task.available_credits || 0) < (task.credits || 0)} onClick={submit}
                className="rounded-lg border border-current px-5 py-3 disabled:opacity-40">{zh ? "确认并开始" : "Confirm and start"}</button>
              {(task.available_credits || 0) < (task.credits || 0) && <button className="ml-4 underline" onClick={() => {
                setTopUp({ required: task.credits || 0, available: task.available_credits || 0,
                  jobLabel: "ASL MCP", surface: "asl-mcp" });
                setModal("topup");
              }}>{zh ? "充值" : "Add credits"}</button>}
            </section>
          )}
          {task?.project_id && <section className="rounded-xl border border-black/10 p-5">
            <h2 className="mb-3 text-xl font-semibold">{zh ? "任务状态" : "Task status"}</h2>
            <p>{task.state}</p>
            {task.failure_reason && <p className="mt-3">{task.failure_reason}</p>}
            <p className="mt-3 text-sm">{zh ? "AI 英文草稿需要审阅。可返回 Claude 或 Codex 查询同一任务。" : "AI English draft requires review. Return to Claude or Codex to check this same task."}</p>
            <div className="mt-5 flex flex-wrap gap-4">
              {task.srt_url && <a href={task.srt_url} onClick={() => trackAslMcp("srt_download_click")} className="underline">{zh ? "下载 SRT" : "Download SRT"}</a>}
              {task.video_url && <a href={task.video_url} onClick={() => trackAslMcp("video_download_click")} className="underline">{zh ? "下载字幕视频" : "Download captioned video"}</a>}
              {task.edit_url && <a href={task.edit_url} className="underline">{zh ? "打开项目" : "Open project"}</a>}
              <button onClick={() => refresh().catch((error: Error) => setMessage(error.message))} className="underline">{zh ? "刷新" : "Refresh"}</button>
            </div>
            {task.srt_url && <fieldset className="mt-6">
              <legend className="mb-3">{zh ? "对照视频后，这份英文草稿可用吗？" : "After checking the signing, is this draft usable?"}</legend>
              <div className="flex flex-wrap gap-3">{([
                ["usable", zh ? "可用" : "Usable"],
                ["needs_edits", zh ? "需要修改" : "Needs edits"],
                ["unusable", zh ? "不可用" : "Unusable"],
              ] as const).map(([verdict, label]) => <button key={verdict} className="rounded-lg border px-3 py-2" onClick={async () => {
                try {
                  await aslMcpRequest(`/asl-mcp/jobs/${task.project_id}/feedback`, {
                    method: "POST", body: JSON.stringify({ verdict }),
                  });
                  setMessage(zh ? "反馈已记录。" : "Feedback recorded.");
                } catch (error) { setMessage((error as Error).message); }
              }}>{label}</button>)}</div>
            </fieldset>}
            {task.segments?.map((segment) => <p key={segment.line_number} className="mt-4 text-sm">{segment.text}</p>)}
          </section>}
        </>
      )}
      <p role="status" className="mt-5 text-sm">{busy ? (zh ? "处理中…" : "Working…") : message}</p>
    </div>
  );
}
