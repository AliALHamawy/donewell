"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Folder } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchFolders } from "@/store/slices/foldersSlice";
import { setView } from "@/store/slices/viewSlice";
import { getFolderAccent } from "@/lib/folders";
import SectionOfTasks from "@/components/myComponents/SectionOfTasks";
import SectionOfNotes from "@/components/myComponents/SectionOfNotes";
import Toggler from "@/components/myComponents/Toggler";

interface WorkspaceViewProps {
    folderId: string;
    initialTab?: "tasks" | "notes";
}

export default function WorkspaceView({
    folderId,
    initialTab = "tasks",
}: WorkspaceViewProps) {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const searchParams = useSearchParams();

    const activeView = useAppSelector((state) => state.view.activeView);
    const { items: folders, status: foldersStatus } = useAppSelector(
        (state) => state.folders
    );

    const tabParam = searchParams.get("tab") ?? searchParams.get("tap");
    const resolvedTab =
        tabParam === "notes" || tabParam === "tasks" ? tabParam : initialTab;

    useEffect(() => {
        if (foldersStatus === "idle") {
            dispatch(fetchFolders());
        }
    }, [dispatch, foldersStatus]);

    useEffect(() => {
        if (resolvedTab === "notes" && activeView !== "notes") {
            dispatch(setView("notes"));
        } else if (resolvedTab === "tasks" && activeView !== "tasks") {
            dispatch(setView("tasks"));
        }
    }, [resolvedTab, activeView, dispatch]);

    const currentFolder = folders.find((f) => f.id === folderId) ?? null;
    const isMissingFolder =
        foldersStatus === "succeeded" && !currentFolder;

    useEffect(() => {
        if (isMissingFolder) {
            router.replace("/");
        }
    }, [isMissingFolder, router]);

    const accent = getFolderAccent(currentFolder?.color);

    return (
        <div className="flex w-full flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Folders
                    </Link>

                    {currentFolder && (
                        <div className="flex items-center gap-2">
                            <Folder
                                className={`size-5 rounded border p-0.5 ${accent.bgSoftClass} ${accent.borderSoftClass} ${accent.textClass}`}
                            />
                            <h1 className="text-lg font-semibold">
                                {currentFolder.name}
                            </h1>
                        </div>
                    )}
                </div>

                <Toggler />
            </div>

            {isMissingFolder ? (
                <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                    Folder not found. Redirecting to workspace...
                </div>
            ) : activeView === "tasks" ? (
                <SectionOfTasks folderId={folderId} />
            ) : (
                <SectionOfNotes folderId={folderId} />
            )}
        </div>
    );
}