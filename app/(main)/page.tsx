import FoldersHub from "@/components/myComponents/FoldersHub";
import WorkspaceView from "@/components/myComponents/WorkspaceView";
import { ClientProviders } from "@/store/ClientProviders";

interface PageProps {
  searchParams: Promise<{
    folder?: string;
    tab?: "tasks" | "notes";
    tap?: "tasks" | "notes"; // fallback مؤقت لرابطك القديم
  }>;
}

export default async function Home({ searchParams }: PageProps) {
  const params = await searchParams;

  const rawTab = params.tab ?? params.tap;
  const currentView = rawTab === "notes" ? "notes" : "tasks";
  const activeFolderId = params.folder?.trim() || null;

  return (
    <ClientProviders initialView={currentView}>
      <div className="m-auto flex w-full max-w-5xl flex-col items-start justify-center gap-8 p-3">
        {activeFolderId ? (
          <WorkspaceView folderId={activeFolderId} initialTab={currentView} />
        ) : (
          <FoldersHub />
        )}
      </div>
    </ClientProviders>
  );
}