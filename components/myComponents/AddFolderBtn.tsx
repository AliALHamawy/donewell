"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import FolderDialog from "./FolderDialog";

const AddFolderBtn = () => {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 py-2 h-11 shrink-0 px-5"
            >
                <Plus className="size-4" />New Folder
            </button>

            <FolderDialog open={open} onOpenChange={setOpen} />
        </>
    );
};

export default AddFolderBtn;