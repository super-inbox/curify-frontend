import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import { Link } from "@/i18n/navigation";
import ToolsNavigation from "../ToolsNavigation";
import McpIntroduction from "./McpIntroduction";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const zh = locale === "zh";
  const prefix = locale === "en" ? "" : `/${locale}`;
  const title = zh ? "Curify MCP — 连接 Claude 和 Codex" : "Curify MCP Tools for Claude and Codex";
  const description = zh ? "连接 Curify MCP，在 Claude 和 Codex 中翻译 ASL 视频或生成包装效果图。查看连接步骤、上传流程和积分报价。" : "Connect Curify MCP to Claude and Codex for ASL video translation and packaging mockups. Explore the tools, upload workflow and credit quotes.";
  const url = `${SITE_URL}${prefix}/tools/mcp`;
  return {
    title,
    description,
    openGraph: { title, description, url, siteName: "Curify", type: "website", locale: zh ? "zh_CN" : "en_US" },
    twitter: { card: "summary", title, description },
    alternates: { canonical: `${SITE_URL}${prefix}/tools/mcp`, languages: {
      "x-default": `${SITE_URL}/tools/mcp`, en: `${SITE_URL}/tools/mcp`, zh: `${SITE_URL}/zh/tools/mcp`,
    } },
    robots: locale === "en" || zh ? { index: true, follow: true } : { index: false, follow: true },
  };
}
export default async function McpPage({ params }: Props) {
  const { locale } = await params;
  const zh = locale === "zh";
  return <main className="min-h-screen"><ToolsNavigation />
    <header className="mx-auto mb-10 max-w-[1400px] px-6 sm:px-10"><h1 className="mb-4 text-3xl leading-tight sm:text-4xl font-semibold text-[var(--c1)]">{zh ? "连接 Curify 工具到 Claude 和 Codex" : "Connect Curify tools to Claude and Codex"}</h1><p className="max-w-3xl text-lg leading-relaxed text-[var(--c2)]">{zh ? "共用账户、积分和任务记录。每次付费生成前，在 Curify 上传素材并确认报价。" : "One account, shared credits and task history. Upload source files and approve the quote on Curify before each paid generation."}</p>
<div className="mt-8 grid gap-4 md:grid-cols-2">      <Link href="#asl-connector" className="group flex h-full flex-col rounded-2xl bg-white border border-[var(--c5)] p-6 sm:p-8 transition-colors hover:border-[var(--p-blue)]"><h2 className="mb-3 text-xl font-semibold text-[var(--c1)]">{zh ? "ASL 视频翻译 MCP" : "ASL Video Translation MCP"}</h2><p className="flex-1 leading-relaxed text-[var(--c2)]">{zh ? "手语视频 → 英文草稿、SRT 字幕和带字幕视频。" : "Signing video → English drafts, SRT subtitles and captioned video."}</p><span className="mt-6 inline-block text-sm font-medium text-[var(--p-blue)]">{zh ? "查看连接与上传说明 →" : "Connection and upload guide →"}</span></Link>      <Link href="/tools/mcp/packaging" className="group flex h-full flex-col rounded-2xl bg-white border border-[var(--c5)] p-6 sm:p-8 transition-colors hover:border-[var(--p-blue)]"><h2 className="mb-3 text-xl font-semibold text-[var(--c1)]">{zh ? "包装效果图 MCP" : "Packaging Mockup MCP"}</h2><p className="flex-1 leading-relaxed text-[var(--c2)]">{zh ? "平面刀模图 → 纸盒包装展示图。查看支持的文件、尺寸、视角和报价流程。" : "Flat dieline → folded carton presentation image. Explore supported files, dimensions, views and the quote workflow."}</p><span className="mt-6 inline-block text-sm font-medium text-[var(--p-blue)]">{zh ? "查看连接与上传说明 →" : "Connection and upload guide →"}</span></Link></div>
    </header><McpIntroduction zh={zh} /></main>;
}
