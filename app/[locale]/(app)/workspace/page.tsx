// app/[locale]/workspace/page.tsx
import WorkspaceStudio from "./WorkspaceStudio";
import {workspaceStudioEnabled} from "@/lib/workspaceStudio";
import WorkspaceClient from "./WorkspaceClientPage";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{view?:string}> }) {
  const { locale } = await params;
  const query = await searchParams;
  if(workspaceStudioEnabled && query.view !== "library")return <WorkspaceStudio locale={locale}/>;
  return (
    <main className="min-h-screen">
      <WorkspaceClient locale={locale} />
    </main>
  );
}
