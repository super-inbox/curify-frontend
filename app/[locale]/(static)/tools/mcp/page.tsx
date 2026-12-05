import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import ToolsNavigation from "../ToolsNavigation";
import McpIntroduction from "./McpIntroduction";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const zh = locale === "zh";
  const prefix = locale === "en" ? "" : `/${locale}`;
  const title = zh ? "ASL MCP 连接器 — 连接 Claude 和 Codex" : "ASL MCP Connector for Claude and Codex";
  const description = zh ? "连接 Curify ASL MCP，将手语视频转为英文翻译草稿、SRT 字幕和字幕视频。查看 Claude、Codex 连接步骤、积分费用和审阅流程。" : "Connect Curify ASL MCP to Claude and Codex. Turn sign language videos into English drafts, SRT subtitles and captioned MP4s. Setup, credits and review guide.";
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
  return <main className="min-h-screen"><ToolsNavigation /><McpIntroduction zh={locale === "zh"} /></main>;
}
