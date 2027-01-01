"use client";

import Link from "next/link";
import { ArrowUpRight, Ellipsis, Folder } from "lucide-react";
import { formatFolderUpdatedLabel, getFolderAccent } from "@/lib/folders";
import type { FolderWithCounts } from "@/types/folders";

interface FolderCardProps {
    folder: FolderWithCounts;
}

const FolderCard = ({ folder }: FolderCardProps) => {
    const accent = getFolderAccent(folder.color);
    return (
        <>
            <div className="flex flex-col w-full border border-accent rounded-xl bg-card shadow-[var(--shadow-panel)] overflow-hidden group transition-all duration-300 ease-in-out hover:shadow-[var(--shadow-panel-hover)] hover:border-primary/40 hover:-translate-y-1">
                <div className="p-4 py-6 flex items-center w-full justify-between border-b border-accent transition-all duration-300 ease-in-out group-hover:border-primary/40">
                    <div className="flex items-center gap-2">
                        <Folder className={`size-10 p-2 rounded-md ${accent.bgSoftClass} ${accent.borderSoftClass} ${accent.textClass}`} />
                        <div className="flex flex-col items-start h-full justify-between">
                            <h3 className="font-semibold text-lg">{folder.name}</h3>
                            <span className="text-sm text-muted-foreground">{formatFolderUpdatedLabel(folder.updated_at)}</span>
                        </div>
                    </div>
                    <Ellipsis className="size-5 text-muted-foreground" />
                </div>
                <div className="p-4 flex items-center w-full justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex gap-3">
                            <span className="text-sm text-muted-foreground"><span className="font-semibold text-primary">{folder.tasks_count}</span> tasks</span>
                            <span className="text-sm text-muted-foreground"><span className="font-semibold text-primary">{folder.notes_count}</span> notes</span>
                        </div>
                    </div>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:scale-110 group-hover:text-primary ease-in-out" />
                </div>
            </div>
        </>
    )
}

export default FolderCard