import ToolsNavigation from "../../../../ToolsNavigation";
import PackagingTask from "./PackagingTask";
export const metadata = { title: "Review your packaging mockup — Curify", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params;
  return <main className="min-h-screen"><ToolsNavigation /><PackagingTask draftId={draftId} /></main>;
}
