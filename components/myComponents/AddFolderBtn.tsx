"use client";

import { Plus } from "lucide-react";

interface AddFolderBtnProps {
    onOpenForm: () => void;
    disabled?: boolean;
}

const AddFolderBtn = ({ onOpenForm, disabled = false }: AddFolderBtnProps) => {
    return (
        <button
            type="button"
            onClick={onOpenForm}
            disabled={disabled}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 py-2 h-11 shrink-0 px-5"
        >
            <Plus className="size-4" />
            <span className="hidden sm:inline">New Folder</span>
        </button>
    );
};

export default AddFolderBtn;