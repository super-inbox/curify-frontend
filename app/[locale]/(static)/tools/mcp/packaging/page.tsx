import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import ToolsNavigation from "../../ToolsNavigation";
import PackagingIntroduction from "./PackagingIntroduction";
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const zh = locale === "zh";
  const prefix = locale === "en" ? "" : `/${locale}`;
  const title = zh ? "包装效果图 MCP — 连接 Claude 和 Codex" : "Packaging Mockup MCP for Claude and Codex";
  const description = zh ? "连接 Curify MCP，上传包装刀模图并确认尺寸与积分报价，生成纸盒包装展示效果图。支持 PNG、JPEG、WebP，正面和 45° 视角。" : "Connect Curify MCP to create carton packaging mockups in Claude and Codex. Upload a dieline, confirm dimensions and credits, then download the image.";
  const url = `${SITE_URL}${prefix}/tools/mcp/packaging`;
  return { title, description, alternates: { canonical: url, languages: { en: `${SITE_URL}/tools/mcp/packaging`, zh: `${SITE_URL}/zh/tools/mcp/packaging`, "x-default": `${SITE_URL}/tools/mcp/packaging` } }, robots: { index: locale === "en" || zh, follow: true }, openGraph: { title, description, url, siteName: "Curify", type: "website", locale: zh ? "zh_CN" : "en_US" }, twitter: { card: "summary", title, description } };
}
export default async function Page({ params }: Props) {
  const { locale } = await params;
  return <main className="min-h-screen"><ToolsNavigation /><PackagingIntroduction zh={locale === "zh"} /></main>;
}
