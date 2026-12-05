"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useSetAtom, useAtomValue } from "jotai";
import { drawerAtom, userAtom } from "@/app/atoms/atoms";
import { aslMcpRequest } from "@/services/aslMcp";

export default function McpAuthorize() {
  const requestId = useSearchParams().get("request");
  const zh = useLocale() === "zh";
  const user = useAtomValue(userAtom);
  const showLogin = useSetAtom(drawerAtom);
  const [details, setDetails] = useState<{ client_name: string; redirect_uri: string; scope: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!requestId || !localStorage.getItem("access_token")) return;
    aslMcpRequest<typeof details>(`/mcp/oauth/consent/${encodeURIComponent(requestId)}`)
      .then(setDetails).catch((error: Error) => setMessage(error.message));
  }, [requestId, user]);

  async function decide(approve: boolean) {
    setBusy(true);
    try {
      const result = await aslMcpRequest<{ redirect_url: string }>("/mcp/oauth/consent", {
        method: "POST", body: JSON.stringify({ request_id: requestId, approve }),
      });
      window.location.assign(result.redirect_url);
    } catch (error) { setMessage((error as Error).message); setBusy(false); }
  }

  return <section className="mx-auto max-w-2xl px-6 pb-20 text-[var(--c1)]">
    <h1 className="mb-5 text-3xl font-semibold">{zh ? "连接 Curify 账户" : "Connect your Curify account"}</h1>
    {!details ? <button onClick={() => showLogin("signin")} className="rounded-lg border px-5 py-3">{zh ? "登录并查看授权" : "Sign in to review access"}</button> : <>
      <p className="mb-4">{details.client_name}</p>
      <p className="mb-4">{zh ? "允许这个客户端创建 ASL 翻译草稿并读取你的任务和字幕。付费处理仍需你在 Curify 确认。" : "Allow this client to create ASL drafts and read your tasks and subtitles. Paid processing still requires your confirmation on Curify."}</p>
      <p className="mb-6 break-all text-sm">{zh ? "返回地址" : "Return address"} · {details.redirect_uri}</p>
      <div className="flex gap-4"><button disabled={busy} onClick={() => decide(true)} className="rounded-lg border px-5 py-3">{zh ? "授权连接" : "Authorize connection"}</button>
        <button disabled={busy} onClick={() => decide(false)} className="px-5 py-3">{zh ? "取消" : "Cancel"}</button></div>
    </>}
    <p role="status" className="mt-5">{message}</p>
  </section>;
}
