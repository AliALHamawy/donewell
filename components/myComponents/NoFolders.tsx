"use client";
import { useState } from "react";
import { FolderWithCounts } from "@/types/folders";
import { FolderOpen } from 'lucide-react';
import AddFolderBtn from './AddFolderBtn';

const NoFolders = () => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingFolder, setEditingFolder] = useState<FolderWithCounts | null>(null);

    const handleOpenCreate = () => {
        setEditingFolder(null);
        setDialogOpen(true);
    };
    return (
        <div className="w-full flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card px-6 text-center shadow-[var(--shadow-panel)]">
            <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground" data-tsd-source="/src/components/notes-view.tsx:133:13">
                <FolderOpen className="size-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">Create your first folder</h2>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">Create your first folder to start adding tasks and notes.</p>
            <AddFolderBtn onOpenForm={handleOpenCreate} />
        </div>
    )
}

export default NoFolders