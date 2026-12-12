"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useAtomValue, useSetAtom } from "jotai";
import { userAtom, drawerAtom, modalAtom, topUpContextAtom } from "@/app/atoms/atoms";
import { Link } from "@/i18n/navigation";
import ButtonNormal from "@/app/[locale]/_components/button/ButtonNormal";
import { imageService } from "@/services/image";
import { mcpRequest, trackPackagingMcp, type PackagingTask as Task, type PackagingInput } from "@/services/packagingMcp";

const inputClass = "mt-2 w-full rounded-lg border border-[var(--c5)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--p-blue)]";
const terminal = ["COMPLETED", "APPROVED", "FAILED", "CANCELLED"];
export default function PackagingTask({ draftId }: { draftId: string }) {
  const zh = useLocale() === "zh";
  const user = useAtomValue(userAtom);
  const login = useSetAtom(drawerAtom);
  const modal = useSetAtom(modalAtom);
  const topup = useSetAtom(topUpContextAtom);
  const [task, setTask] = useState<Task | null>(null);
  const [fields, setFields] = useState({ w_mm: "", h_mm: "", d_mm: "", angle: "45" });
  const [imagePath, setImagePath] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [approved, setApproved] = useState(false);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now());
  const version = useRef(0);
  const hydrated = useRef(false);
  const dirty = useRef(false);
  const path = `/packaging-mcp/drafts/${encodeURIComponent(draftId)}`;

  const refresh = useCallback(async () => {
    const stamp = version.current;
    let current = await mcpRequest<Task>(path);
    if (current.project_id) current = await mcpRequest<Task>(`/packaging-mcp/jobs/${encodeURIComponent(current.project_id)}`);
    if (stamp !== version.current) return;
    setTask(current); setApproved(false); setNow(Date.now());
    if (!hydrated.current && current.requirements) {
      const data = current.requirements;
      setFields({ w_mm: data.w_mm?.toString() ?? "", h_mm: data.h_mm?.toString() ?? "", d_mm: data.d_mm?.toString() ?? "", angle: data.angle ?? "45" });
      setImagePath(data.image_path ?? ""); hydrated.current = true;
    }
  }, [path]);

  useEffect(() => {
    version.current++; hydrated.current = false; dirty.current = false;
    setTask(null); setApproved(false); setBusy(false); setImagePath(""); setMessage("");
    setFields({ w_mm: "", h_mm: "", d_mm: "", angle: "45" });
    const authenticated = Boolean(user?.user_id && localStorage.getItem("access_token"));
    setSignedIn(authenticated);
    if (authenticated) refresh().catch((e: Error) => setMessage(e.message));
    return () => { version.current++; };
  }, [user?.user_id, refresh]);

  useEffect(() => {
    const onFocus = () => { if (localStorage.getItem("access_token") && !dirty.current) refresh().catch((e: Error) => setMessage(e.message)); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);
  useEffect(() => {
    if (!task?.project_id || terminal.includes(task.state)) return;
    const timer = setTimeout(() => refresh().catch((e: Error) => setMessage(e.message)), Math.max(10, task.next_poll_seconds ?? 10) * 1000);
    return () => clearTimeout(timer);
  }, [task, refresh]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);

  function changed() {
    dirty.current = true; setApproved(false);
    setTask(t => t ? { ...t, quote_id: undefined, state: "awaiting_input" } : t);
  }
  async function upload(file: File) {
    changed(); setImagePath("");
    if (file.size > 10 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage(zh ? "请选择 10 MB 以内的 PNG、JPEG 或 WebP。" : "Choose a PNG, JPEG or WebP under 10 MB."); return;
    }
    const stamp = version.current;
    setBusy(true); setMessage("");
    try {
      trackPackagingMcp("upload_start");
      const uploaded = await imageService.uploadImage(file);
      if (stamp !== version.current) return;
      setImagePath(uploaded.blob_url);
    } catch (error) { if (stamp === version.current) setMessage((error as Error).message); }
    finally { if (stamp === version.current) setBusy(false); }
  }
  const dimensions = [fields.w_mm, fields.h_mm, fields.d_mm].map(Number);
  const valid = imagePath && dimensions.every(n => Number.isFinite(n) && n > 0 && n <= 2000);
  async function quote() {
    if (!valid) return;
    const stamp = version.current;
    setBusy(true); setMessage(""); setApproved(false);
    try {
      const input: PackagingInput = { image_path: imagePath, w_mm: dimensions[0], h_mm: dimensions[1], d_mm: dimensions[2], angle: fields.angle as "45" | "front" };
      const result = await mcpRequest<Task>(path + "/input", { method: "POST", body: JSON.stringify(input) });
      if (stamp !== version.current) return;
      dirty.current = false; setTask(result); setNow(Date.now());
    } catch (error) { if (stamp === version.current) setMessage((error as Error).message); }
    finally { if (stamp === version.current) setBusy(false); }
  }
  const expired = !task?.expires_at || new Date(task.expires_at).getTime() <= now;
  const shortfall = (task?.available_credits ?? 0) < (task?.credits ?? 0);
  async function submit() {
    if (!task?.quote_id || !approved || expired || shortfall || busy) return;
    const stamp = version.current;
    setBusy(true); setMessage("");
    try {
      trackPackagingMcp("confirm_click");
      await mcpRequest(path + "/confirm", { method: "POST", body: JSON.stringify({ quote_id: task.quote_id }) });
      if (stamp !== version.current) return;
      setApproved(false); await refresh();
    } catch (error) { if (stamp === version.current) setMessage((error as Error).message); }
    finally { if (stamp === version.current) setBusy(false); }
  }
  return <section className="mx-auto max-w-3xl px-6 pb-20 text-[var(--c1)]">
    <h1 className="mb-4 text-3xl font-semibold">{zh ? "包装效果图 · 上传与报价" : "Packaging mockup · upload and quote"}</h1>
    <p className="mb-7 leading-relaxed text-[var(--c2)]">{zh ? "上传平面纸盒刀模图，填写成盒后的尺寸。输出用于展示，请检查文字、图案和比例。设计图会发送给生成模型服务。" : "Upload a flat carton dieline and enter the folded box dimensions. Output is for presentation: check text, artwork and proportions. Your artwork is sent to the generation model service."}</p>
    {!signedIn ? <ButtonNormal onClick={() => login("signin")}>{zh ? "登录 Curify" : "Sign in to Curify"}</ButtonNormal> : !task ? <p>{zh ? "正在读取任务…" : "Loading draft…"}</p> : <>
      {!task.project_id && <div className="mb-6 rounded-2xl border border-[var(--c5)] p-6">
        <label className="block text-sm font-medium" htmlFor="packaging-dieline">{zh ? "刀模图片（PNG / JPEG / WebP，最多 10 MB）" : "Dieline image (PNG / JPEG / WebP, max 10 MB)"}</label>
        <input id="packaging-dieline" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="mt-3 block w-full cursor-pointer text-sm" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); }} />
        {imagePath && <p className="mt-3 text-sm text-[var(--p-blue)]">{zh ? "刀模图已上传" : "Dieline uploaded"}</p>}
        <div className="my-5 grid grid-cols-3 gap-3">{(["w_mm", "h_mm", "d_mm"] as const).map((key, i) => <label key={key} className="text-sm">{(zh ? ["宽（mm）", "高（mm）", "深（mm）"] : ["Width (mm)", "Height (mm)", "Depth (mm)"])[i]}<input type="number" min="0" max="2000" step="any" value={fields[key]} disabled={busy} className={inputClass} onChange={e => { setFields({ ...fields, [key]: e.target.value }); changed(); }} /></label>)}</div>
        <label className="mb-5 block text-sm">{zh ? "视角" : "View"}<select value={fields.angle} disabled={busy} className={inputClass} onChange={e => { setFields({ ...fields, angle: e.target.value }); changed(); }}><option value="45">{zh ? "45° 三分之四视角" : "45° three-quarter view"}</option><option value="front">{zh ? "正面" : "Front"}</option></select></label>
        <ButtonNormal disabled={busy || !valid} onClick={quote}>{zh ? "检查素材并获取报价" : "Check artwork and get quote"}</ButtonNormal>
      </div>}
      {task.quote_id && !task.project_id && <section className="mb-6 rounded-2xl border border-[var(--c5)] p-6">
        <h2 className="mb-4 text-xl font-semibold">{zh ? "确认本次报价" : "Review this quote"}</h2>
        <p className="text-lg font-medium">{task.credits} {zh ? "积分 / 1 张效果图" : "credits / 1 mockup image"}</p>
        <p className="mt-2 text-sm">{zh ? "可用余额" : "Eligible balance"}: {task.available_credits} credits{task.purchased_only ? (zh ? "（购买的积分）" : " (purchased credits)") : ""}</p>
        <p className="mt-2 text-sm">{zh ? "报价有效至" : "Quote expires"}: {task.expires_at && new Date(task.expires_at).toLocaleString()}</p>
        {expired && <p className="mt-3 text-sm">{zh ? "报价已过期，请重新获取。" : "Quote expired. Request a fresh quote."}</p>}
        {shortfall ? <div className="mt-5"><p className="mb-3 text-sm">{zh ? "符合条件的积分不足。免费账户需要购买的积分。" : "Not enough eligible credits. Free-plan accounts need purchased credits."}</p><ButtonNormal onClick={() => { topup({ required: task.credits ?? 0, available: task.available_credits ?? 0, jobLabel: zh ? "包装 MCP" : "Packaging MCP", surface: "packaging-mcp" }); modal("topup"); }}>{zh ? "充值积分" : "Top up credits"}</ButtonNormal></div> : <>
          <label className="my-5 flex cursor-pointer items-start gap-3"><input type="checkbox" checked={approved} disabled={busy || expired} onChange={e => setApproved(e.target.checked)} className="mt-1" /><span className="text-sm">{zh ? "我同意本次积分费用，并确认有权提交此设计图进行处理。" : "I approve this credit cost and confirm I can submit this artwork for processing."}</span></label>
          <ButtonNormal disabled={busy || !approved || expired} onClick={submit}>{zh ? "确认并生成效果图" : "Confirm and generate mockup"}</ButtonNormal>
        </>}
      </section>}
      {task.project_id && <section className="rounded-2xl border border-[var(--c5)] p-6">
        <h2 className="mb-3 text-xl font-semibold">{zh ? "任务状态" : "Task status"}</h2><p>{task.state} · {task.credits_state}</p>
        {task.failure_reason && <p className="mt-3" role="alert">{task.failure_reason}</p>}
        {task.image_url && <><img src={task.image_url} alt={zh ? "生成的包装效果图" : "Generated packaging mockup"} className="mt-5 w-full rounded-xl" /><p className="mt-4"><a href={task.image_url} className="text-[var(--p-blue)] underline" target="_blank" rel="noreferrer" onClick={() => trackPackagingMcp("image_download_click")}>{zh ? "打开 / 下载效果图" : "Open / download mockup"}</a></p></>}
        <div className="mt-5 flex flex-wrap gap-4">{task.edit_url && <a href={task.edit_url} className="underline">{zh ? "查看项目" : "Open project"}</a>}<button className="cursor-pointer underline" onClick={() => refresh().catch((e: Error) => setMessage(e.message))}>{zh ? "刷新状态 / 下载链接" : "Refresh status / download link"}</button><Link href="/tools/mcp/packaging" className="underline">{zh ? "新建 / 修改效果图（重新报价）" : "New mockup / revision (new quote)"}</Link></div>
        <p className="mt-5 text-sm text-[var(--c2)]">{zh ? "可返回 Claude 或 Codex 查询同一任务，不会再次扣生成积分。效果图不作为可印刷或精确制造文件。" : "Return to Claude or Codex for this same job without another generation fee. The image is not a print-ready or measured manufacturing file."}</p>
      </section>}
    </>}
    <p role="status" className="mt-5 text-sm">{busy ? (zh ? "处理中…" : "Working…") : message}</p>
  </section>;
}
