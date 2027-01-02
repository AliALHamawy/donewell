"use client";

import { useState } from "react";
import Link from "next/link";
import {
    ArrowUpRight,
    Ellipsis,
    Folder,
    Pencil,
    Pin,
    Trash,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import FolderDialog from "./FolderDialog";
import DeleteFolderDialog from "./DeleteFolderDialog";
import { formatFolderUpdatedLabel, getFolderAccent } from "@/lib/folders";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateFolderThunk } from "@/store/slices/foldersSlice";
import type { FolderWithCounts } from "@/types/folders";

interface FolderCardProps {
    folder: FolderWithCounts;
}

const FolderCard = ({ folder }: FolderCardProps) => {
    const dispatch = useAppDispatch();
    const mutating = useAppSelector((state) => state.folders.mutating);

    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const [isPinning, setIsPinning] = useState(false);

    const accent = getFolderAccent(folder.color);
    const isPinned = Boolean(folder.is_pinned);
    const folderHref = `/?folder=${encodeURIComponent(folder.id)}&tab=tasks`;

    const handleTogglePin = async () => {
        if (isPinning || mutating) return;
        setIsPinning(true);

        try {
            await dispatch(
                updateFolderThunk({
                    folderId: folder.id,
                    input: { is_pinned: !isPinned },
                })
            ).unwrap();
        } catch (error) {
            console.error("Failed to toggle folder pin:", error);
        } finally {
            setIsPinning(false);
        }
    };

    return (
        <>
            <div className="group relative flex w-full flex-col overflow-hidden rounded-xl border border-accent bg-card shadow-[var(--shadow-panel)] transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-primary/40 hover:shadow-[var(--shadow-panel-hover)]">
                {/* رابط الكارد الكامل */}
                <Link
                    href={folderHref}
                    aria-label={`Open ${folder.name} folder`}
                    className="flex flex-1 flex-col"
                >
                    <div className="flex w-full items-center justify-between border-b border-accent p-4 py-6 pr-14 transition-all duration-300 ease-in-out group-hover:border-primary/40">
                        <div className="flex min-w-0 items-center gap-2">
                            <Folder
                                className={`size-10 shrink-0 rounded-md border p-2 ${accent.bgSoftClass} ${accent.borderSoftClass} ${accent.textClass}`}
                            />
                            <div className="flex h-full min-w-0 flex-col items-start justify-between">
                                <div className="flex min-w-0 items-center gap-2">
                                    <h3 className="truncate text-lg font-semibold">
                                        {folder.name}
                                    </h3>
                                    {isPinned && (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                            <Pin className="size-3 fill-primary" />
                                            Pinned
                                        </span>
                                    )}
                                </div>
                                <span className="text-sm text-muted-foreground">
                                    {formatFolderUpdatedLabel(folder.updated_at)}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex w-full items-center justify-between p-4 transition-colors group-hover:bg-muted/20">
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground">
                                <span className="font-semibold text-primary">
                                    {folder.tasks_count}
                                </span>{" "}
                                tasks
                            </span>
                            <span className="text-sm text-muted-foreground">
                                <span className="font-semibold text-primary">
                                    {folder.notes_count}
                                </span>{" "}
                                notes
                            </span>
                        </div>
                        <ArrowUpRight className="size-4 text-muted-foreground transition-all duration-300 ease-in-out group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:scale-110 group-hover:text-primary" />
                    </div>
                </Link>

                {/* قائمة الخيارات فوق الزاوية العلوية اليمنى بدون تداخل <a> داخل <button> */}
                <div
                    className="absolute right-4 top-6 z-10"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <DropdownMenu>
                        <DropdownMenuTrigger className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-accent-foreground focus:bg-primary/10">
                            <Ellipsis className="size-5" />
                            <span className="sr-only">Open menu</span>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end" className="w-36 space-y-1 bg-card">
                            <DropdownMenuItem
                                disabled={isPinning || mutating}
                                onClick={handleTogglePin}
                                className="flex cursor-pointer items-center gap-2"
                            >
                                <Pin
                                    className={`size-4 ${isPinned ? "fill-primary text-primary" : ""}`}
                                />
                                {isPinned ? "Unpin" : "Pin"}
                            </DropdownMenuItem>

                            <DropdownMenuItem
                                onClick={() => setOpenEdit(true)}
                                className="flex cursor-pointer items-center gap-2"
                            >
                                <Pencil className="size-4" /> Edit
                            </DropdownMenuItem>

                            {!folder.is_default && (
                                <DropdownMenuItem
                                    onClick={() => setOpenDelete(true)}
                                    className="flex cursor-pointer items-center gap-2 text-destructive focus:text-destructive"
                                >
                                    <Trash className="size-4" /> Delete
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <FolderDialog
                open={openEdit}
                onOpenChange={setOpenEdit}
                folderToEdit={folder}
            />

            <DeleteFolderDialog
                open={openDelete}
                onOpenChange={setOpenDelete}
                folder={folder}
            />
        </>
    );
};

export default FolderCard;