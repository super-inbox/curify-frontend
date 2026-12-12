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
      <p className="mb-3">{zh ? "本次申请的权限：" : "Requested access:"}</p>
      <ul className="mb-4 list-disc space-y-2 pl-5">{details.scope.split(" ").filter(Boolean).map(scope => <li key={scope}>{({
        "asl:read": zh ? "读取你的 ASL 翻译任务和字幕" : "Read your ASL tasks and subtitles",
        "asl:write": zh ? "创建 ASL 翻译草稿" : "Create ASL translation drafts",
        "packaging:read": zh ? "读取你的包装任务和效果图" : "Read your packaging tasks and mockup images",
        "packaging:write": zh ? "创建包装效果图草稿" : "Create packaging mockup drafts",
      } as Record<string, string>)[scope] ?? scope}</li>)}</ul>
      <p className="mb-4">{zh ? "付费处理仍需你在 Curify 确认报价。" : "Paid processing still requires you to approve a quote on Curify."}</p>
      <p className="mb-6 break-all text-sm">{zh ? "返回地址" : "Return address"} · {details.redirect_uri}</p>
      <div className="flex gap-4"><button disabled={busy} onClick={() => decide(true)} className="rounded-lg border px-5 py-3">{zh ? "授权连接" : "Authorize connection"}</button>
        <button disabled={busy} onClick={() => decide(false)} className="px-5 py-3">{zh ? "取消" : "Cancel"}</button></div>
    </>}
    <p role="status" className="mt-5">{message}</p>
  </section>;
}
