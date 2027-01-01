"use client";

import { FolderOpen } from "lucide-react";
import AddFolderBtn from "./AddFolderBtn";

const NoFolders = () => {
    return (
        <div className="w-full flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card p-6 text-center shadow-[var(--shadow-panel)]">
            <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
                <FolderOpen className="size-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">
                Create your first folder
            </h2>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                Create your first folder to start adding tasks and notes.
            </p>
            <div className="mt-5">
                <AddFolderBtn />
            </div>
        </div>
    );
};

export default NoFolders;