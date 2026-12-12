// app/[locale]/workspace/page.tsx
import WorkspaceStudio from "./WorkspaceStudio";
import WorkspaceClient from "./WorkspaceClientPage";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { searchParams: Promise<{view?:string; draft?:string}>; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const query = await searchParams;
  if (query.draft || query.view === "studio") return <WorkspaceStudio locale={locale} />;
  return (
    <main className="min-h-screen">
      <WorkspaceClient locale={locale} />
    </main>
  );
}
