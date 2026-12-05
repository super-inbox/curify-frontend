import ToolsNavigation from "../../../ToolsNavigation";
import McpTask from "./McpTask";

export const metadata = { title: "Review your ASL task — Curify", robots: { index: false, follow: false } };

export default async function TaskPage({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params;
  return <main className="min-h-screen"><ToolsNavigation /><McpTask draftId={draftId} /></main>;
}
