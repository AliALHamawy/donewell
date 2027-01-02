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
import SwitchFolderMenu from "./SwitchFolderMenu";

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
            <div className="flex flex-nowrap items-center justify-between gap-1 ">
                <div className="flex items-center gap-1 sm:gap-3">
                    <Link
                        href="/"
                        className="group inline-flex items-center gap-1 rounded-md  px-2 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-primary/30 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                    >
                        <ArrowLeft className="size-4 transition-transform duration-300 ease-in-out group-hover:-translate-x-1" />
                        Back to folders
                    </Link>

                    {currentFolder && (
                        <div className="hidden sm:flex items-center gap-2 text-sm sm:text-md">
                            /
                            <span
                                className={`inline-block size-2.5 shrink-0 rounded-full ${accent.textClass.replace(
                                    "text-",
                                    "bg-"
                                )}`}
                            />
                            <h1 className="text-sm sm:text-md font-medium text-foreground">
                                {currentFolder.name}
                            </h1>
                        </div>
                    )}
                </div>
                <SwitchFolderMenu currentFolderId={folderId}/>
            </div>
            <Toggler />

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