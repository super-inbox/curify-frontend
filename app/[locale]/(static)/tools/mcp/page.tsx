import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import ToolsNavigation from "../ToolsNavigation";
import McpIntroduction from "./McpIntroduction";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const zh = locale === "zh";
  const prefix = locale === "en" ? "" : `/${locale}`;
  return {
    title: zh ? "Curify ASL MCP — 连接 Claude 和 Codex" : "Curify ASL MCP — Connect Claude and Codex",
    description: zh ? "在 Claude 和 Codex 中用 Curify 生成 ASL 视频的英文草稿、SRT 和字幕视频。查看连接步骤与积分费用。"
      : "Translate ASL videos into English subtitle drafts with Curify in Claude and Codex. Connection instructions, credits and review workflow.",
    alternates: { canonical: `${SITE_URL}${prefix}/tools/mcp`, languages: {
      en: `${SITE_URL}/tools/mcp`, zh: `${SITE_URL}/zh/tools/mcp`,
    } },
    robots: locale === "en" || zh ? undefined : { index: false, follow: true },
  };
}
export default async function McpPage({ params }: Props) {
  const { locale } = await params;
  return <main className="min-h-screen"><ToolsNavigation /><McpIntroduction zh={locale === "zh"} /></main>;
}
