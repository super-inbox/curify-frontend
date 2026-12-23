"use client";

import ButtonNormal from "@/app/[locale]/_components/button/ButtonNormal";
import { useEffect, useState } from "react";
import { useSetAtom } from "jotai";
import { drawerAtom } from "@/app/atoms/atoms";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { aslMcpRequest, AslMcpCapabilities, trackAslMcp } from "@/services/aslMcp";

export default function McpIntroduction({ zh }: { zh: boolean }) {
  const [capabilities, setCapabilities] = useState<AslMcpCapabilities | null>(null);
  const [client, setClient] = useState<"claude" | "codex">("claude");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const showLogin = useSetAtom(drawerAtom);
  const router = useRouter();
  useEffect(() => {
    trackAslMcp("page_view");
    aslMcpRequest<AslMcpCapabilities>("/asl-mcp/capabilities").then(setCapabilities)
      .catch(() => setMessage(zh ? "连接器正在准备中，请稍后查看。" : "The connector is being prepared. Please check back."));
  }, [zh]);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      trackAslMcp("endpoint_copy", client);
      setMessage(zh ? "已复制" : "Copied");
    } catch {
      setMessage(zh ? "请手动选择并复制地址。" : "Select and copy the address manually.");
    }
  }

  async function start() {
    if (!localStorage.getItem("access_token")) { showLogin("signin"); return; }
    setBusy(true);
    trackAslMcp("draft_start", client);
    try {
      const draft = await aslMcpRequest<{ draft_id: string }>("/asl-mcp/drafts", {
        method: "POST", body: JSON.stringify({ request_key: crypto.randomUUID() }),
      });
      router.push(`/tools/mcp/task/${draft.draft_id}`);
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }

  const url = capabilities?.connection_url || "";
  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24 text-[var(--c1)] sm:px-10">
      <header id="asl-connector" className="mb-8 max-w-3xl scroll-mt-24">
        <h2 className="mb-3 text-2xl font-semibold leading-tight sm:text-3xl">
          {zh ? "在 Claude 和 Codex 中翻译 ASL 视频" : "Translate ASL videos in Claude and Codex"}
        </h2>
        <p className="max-w-3xl leading-relaxed text-[var(--c2)]">
          {zh ? "用 Curify 生成英文草稿、SRT 字幕和带字幕的视频。账户和积分与网站共用。"
            : "Use Curify to create English drafts, SRT subtitles and captioned videos. Use the same account and credits as the website."}
        </p>
      </header>
      <section className="mb-8 rounded-2xl border border-[var(--c5)] bg-white p-6 sm:p-8" aria-labelledby="connect-heading">
        <h2 id="connect-heading" className="mb-5 text-2xl font-semibold">{zh ? "连接 Curify" : "Connect Curify"}</h2>
        <div className="mb-6 flex gap-2" role="group" aria-label={zh ? "选择客户端" : "Choose your client"}>
          {(["claude", "codex"] as const).map((name) => (
            <button key={name} aria-pressed={client === name} onClick={() => { setClient(name); trackAslMcp("guide_view", name); }}
              className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${client === name ? "border-[var(--p-blue)] bg-blue-50 text-[var(--p-blue)]" : "border-[var(--c5)] text-[var(--c2)] hover:bg-black/5"}`}>
              {name === "claude" ? "Claude" : "Codex"}
            </button>
          ))}
        </div>
        <ol className="mb-6 list-decimal space-y-3 pl-5 leading-relaxed">
          <li>{client === "claude"
            ? (zh ? "在 Claude 的 Connectors 设置里添加自定义连接器。" : "In Claude's Connectors settings, add a custom connector.")
            : (zh ? "在 Codex 的 MCP 设置里添加远程 HTTP 服务，也可以使用下方 CLI 命令。" : "Add a remote HTTP server in Codex MCP settings, or use the CLI command below.")}</li>
          <li>{zh ? "填入下方服务器地址，登录 Curify 并确认授权范围。" : "Enter the server address below, sign in to Curify and review the requested access."}</li>
          <li>{zh ? "启用工具，然后发送下面的示例请求。视频通过 Curify 上传页提交。" : "Enable the tools and try the example below. Submit your video through the Curify upload page."}</li>
        </ol>
        {capabilities?.available ? (
          <>
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-black/5 p-4">
              <code className="min-w-0 flex-1 break-all text-sm">{url}</code>
              <ButtonNormal whiteConfig={["no-highlight"]} onClick={() => copy(url)}>{zh ? "复制地址" : "Copy URL"}</ButtonNormal>
            </div>
            {client === "codex" && <pre className="mt-4 overflow-x-auto rounded-lg bg-black/5 p-4 text-sm">
              { `codex mcp add curify-asl --url ${url}\ncodex mcp login curify-asl --scopes asl:read,asl:write,packaging:read,packaging:write` }
            </pre>}
            <p className="mt-4 text-sm">{zh ? "当前为小范围试点，处理任务需要账户已开通 NEON 试点。" : "Limited pilot. Processing requires NEON pilot access on your account."}</p>
            <ButtonNormal disabled={busy} onClick={start} className="mt-5">
              {busy ? (zh ? "准备中…" : "Preparing…") : (zh ? "打开上传与报价页面" : "Open upload and quote")}
            </ButtonNormal>
          </>
        ) : <p>{zh ? "连接器尚未开放。可先使用网站 ASL 工具。" : "The connector is not open yet. You can use the ASL website tool."}</p>}
      </section>
      <section className="mb-8 rounded-2xl border border-[var(--c5)] bg-[rgba(var(--p-blue-rgb),0.04)] p-6 sm:p-8">
        <h2 className="mb-4 text-2xl font-semibold">{zh ? "试试这个请求" : "Try this request"}</h2>
        <blockquote className="border-l-2 border-[var(--p-blue)] pl-5 leading-relaxed">
          {zh ? "用 Curify 把我的 ASL 视频翻译成英文，先给我报价，再生成 SRT 和带字幕的视频。"
            : "Use Curify to translate my ASL video into English. Show me the quote first, then create an SRT and a captioned video."}
        </blockquote>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--c5)] bg-white p-6 sm:p-8"><h2 className="mb-3 text-xl font-semibold">{zh ? "费用和交付" : "Credits and delivery"}</h2>
          <p className="leading-relaxed text-[var(--c2)]">{zh
            ? `按源视频每开始一分钟 ${capabilities?.credits_per_started_minute ?? 8} 积分计费。上传后测量时长，确认价格才开始处理。查询和重复下载免费。处理失败释放预留积分。`
            : `${capabilities?.credits_per_started_minute ?? 8} credits per started source minute. The server measures your upload and shows the price before you confirm. Status checks and repeat downloads are free. Failed processing releases reserved credits.`}</p>
        </div>
        <div className="rounded-2xl border border-[var(--c5)] bg-white p-6 sm:p-8"><h2 className="mb-3 text-xl font-semibold">{zh ? "审阅英文草稿" : "Review the English draft"}</h2>
          <p className="leading-relaxed text-[var(--c2)]">{zh
            ? "这是 AI 生成的手语翻译草稿。请对照原视频核对意思和时间轴，再分享或使用。视频会提交给 Google 模型服务处理。"
            : "This is an AI-generated sign-language translation draft. Check meaning and timing against the signing before sharing or using it. Video is processed by Google's model service."}</p>
        </div>
      </section>
      <p className="mt-8 text-sm text-[var(--c2)]"><Link href="/tools/asl-video-translator" className="font-medium text-[var(--p-blue)] underline underline-offset-4">{zh ? "了解 ASL 视频翻译工具" : "Explore the ASL video translator"}</Link></p>
      <p role="status" className="mt-6 text-sm">{message}</p>
    </div>
  );
}
