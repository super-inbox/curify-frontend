"use client";
import { PACKAGING_MOCKUP_CREDITS } from "@/lib/pricing";
import { useEffect, useState } from "react";
import { useSetAtom } from "jotai";
import { drawerAtom } from "@/app/atoms/atoms";
import { Link, useRouter } from "@/i18n/navigation";
import ButtonNormal from "@/app/[locale]/_components/button/ButtonNormal";
import { mcpRequest, trackPackagingMcp, type PackagingCapabilities } from "@/services/packagingMcp";

export default function PackagingIntroduction({ zh }: { zh: boolean }) {
  const [caps, setCaps] = useState<PackagingCapabilities | null>(null);
  const [client, setClient] = useState<"claude" | "codex">("claude");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const login = useSetAtom(drawerAtom);
  const router = useRouter();
  useEffect(() => {
    trackPackagingMcp("page_view");
    mcpRequest<PackagingCapabilities>("/packaging-mcp/capabilities").then(setCaps)
      .catch(() => setMessage(zh ? "连接器正在准备中。" : "The connector is being prepared."));
  }, [zh]);
  async function start() {
    if (!localStorage.getItem("access_token")) { login("signin"); return; }
    setBusy(true);
    try {
      trackPackagingMcp("draft_start", client);
      const draft = await mcpRequest<{ draft_id: string }>("/packaging-mcp/drafts", {
        method: "POST", body: JSON.stringify({ request_key: crypto.randomUUID() }),
      });
      router.push(`/tools/mcp/packaging/task/${draft.draft_id}`);
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  async function copy() {
    if (!caps?.connection_url) return;
    try { await navigator.clipboard.writeText(caps.connection_url); trackPackagingMcp("endpoint_copy", client); setMessage(zh ? "已复制" : "Copied"); }
    catch { setMessage(zh ? "请手动复制服务器地址。" : "Copy the server address manually."); }
  }
  return <div className="mx-auto max-w-[1400px] px-6 pb-20 text-[var(--c1)] sm:px-10">
    <header className="mb-10 max-w-3xl"><h1 className="mb-5 text-4xl font-semibold">{zh ? "在 Claude 和 Codex 中制作包装效果图" : "Packaging mockups in Claude and Codex"}</h1>
      <p className="text-lg leading-relaxed text-[var(--c2)]">{zh ? "上传平面包装刀模图，填写盒子宽、高、深，生成折叠包装展示图。共用 Curify 账户和积分，每次生成前确认费用。" : "Upload a flat carton dieline, confirm the box dimensions, and create a folded packaging presentation image. Use your existing Curify account and approve the credits before generation."}</p></header>
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-2xl border border-[var(--c5)] p-6 sm:p-8"><h2 className="mb-5 text-2xl font-semibold">{zh ? "连接 Curify MCP" : "Connect Curify MCP"}</h2>
        <div className="mb-5 flex gap-2" role="group" aria-label={zh ? "选择客户端" : "Choose your client"}>{(["claude", "codex"] as const).map(name => <button key={name} aria-pressed={client === name} onClick={() => { setClient(name); trackPackagingMcp("guide_view", name); }} className={`cursor-pointer rounded-lg border px-4 py-2 transition-colors ${client === name ? "border-[var(--p-blue)] bg-blue-50 text-[var(--p-blue)]" : "border-[var(--c5)] hover:bg-black/5"}`}>{name === "claude" ? "Claude" : "Codex"}</button>)}</div>
        <ol className="mb-6 list-decimal space-y-3 pl-5 leading-relaxed"><li>{client === "claude" ? (zh ? "在 Claude 的 Connectors 设置中添加自定义连接器。" : "Add a custom connector in Claude's Connectors settings.") : (zh ? "在 Codex 的 MCP 设置中添加远程 HTTP 服务。" : "Add a remote HTTP server in Codex MCP settings.")}</li><li>{zh ? "登录 Curify，检查并授予包装工具权限。已有 ASL 连接需要重新授权包装权限。" : "Sign in to Curify and review the packaging permissions. Existing ASL connections need renewed consent for packaging access."}</li><li>{zh ? "发送示例请求，在 Curify 上传设计稿并确认报价，再返回客户端查看结果。" : "Send the example request, upload your artwork and approve the quote on Curify, then return to your client for the result."}</li></ol>
        {caps?.available ? <><code className="mb-4 block break-all rounded-lg bg-black/5 p-4 text-sm">{caps.connection_url}</code><ButtonNormal onClick={copy} whiteConfig={["no-highlight"]}>{zh ? "复制服务器地址" : "Copy server URL"}</ButtonNormal>{client === "codex" && <pre className="mt-4 overflow-x-auto rounded-lg bg-black/5 p-4 text-sm">{`codex mcp add curify --url ${caps.connection_url}\ncodex mcp login curify --scopes asl:read,asl:write,packaging:read,packaging:write`}</pre>}<div className="mt-5"><ButtonNormal disabled={busy} onClick={start}>{busy ? (zh ? "准备中…" : "Preparing…") : (zh ? "上传刀模并查看报价" : "Upload a dieline and review quote")}</ButtonNormal></div></> : <p>{zh ? "包装 MCP 尚未开放，可先使用网站包装工具。" : "Packaging MCP is not open yet. Use the website packaging tool for now."}</p>}
      </section>
      <section className="rounded-2xl bg-[rgba(var(--p-blue-rgb),0.04)] p-6 sm:p-8"><h2 className="mb-4 text-2xl font-semibold">{zh ? "试试这个请求" : "Try this request"}</h2><blockquote className="mb-8 border-l-2 border-[var(--p-blue)] pl-4 leading-relaxed">{zh ? "用 Curify 将我的包装刀模做成 117 × 114 × 39 毫米盒子的 45° 效果图。先让我上传设计稿并确认报价，再生成图片。" : "Use Curify to turn my packaging dieline into a 45-degree mockup of a 117 × 114 × 39 mm box. Let me upload the artwork and approve the quote before generating."}</blockquote>
        <h2 className="mb-3 text-xl font-semibold">{zh ? "输入、费用与交付" : "Inputs, credits and delivery"}</h2><p className="mb-5 leading-relaxed">{zh ? `首版支持 PNG、JPEG、WebP（10 MB 以内）的纸盒刀模图，尺寸单位为毫米，正面或 45° 白底展示。每张 ${caps?.credits_per_mockup ?? PACKAGING_MOCKUP_CREDITS} 积分；免费账户需要购买的积分。失败释放预留积分，查询和下载不重复收费。` : `Start with a PNG, JPEG or WebP carton dieline under 10 MB, dimensions in mm, and a front or 45-degree view on a white studio background. ${caps?.credits_per_mockup ?? PACKAGING_MOCKUP_CREDITS} credits per image; free-plan accounts need purchased credits. Failed jobs release the reserved credits. Queries and downloads have no additional fee.`}</p>
        <p className="text-sm leading-relaxed text-[var(--c2)]">{zh ? "输出用于包装展示，请检查文字、图案和比例。不会生成精确 3D 模型、可印刷刀模或生产文件。PDF / AI 请先导出为图片。设计图会提交给生成模型服务处理；修改需要新建任务并重新确认报价。" : "Review printed text, artwork and proportions. Output is a presentation image, not a measured 3D model, printable dieline or manufacturing file. Export PDF / AI files as images first. Artwork is sent to the generation model service. Revisions require a new draft and quote."}</p>
      </section>
    </div>
    <p className="mt-8"><Link href="/tools/packaging-mockup" className="text-[var(--p-blue)] underline">{zh ? "打开网站包装效果图工具" : "Explore the website packaging mockup tool"}</Link></p><p role="status" className="mt-5 text-sm">{message}</p>
  </div>;
}
