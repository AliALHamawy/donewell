"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { deleteFolderThunk } from "@/store/slices/foldersSlice";
import type { FolderWithCounts } from "@/types/folders";

interface DeleteFolderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    folder: FolderWithCounts;
    onDeleted?: () => void;
}

const DeleteFolderDialog = ({
    open,
    onOpenChange,
    folder,
    onDeleted,
}: DeleteFolderDialogProps) => {
    const dispatch = useAppDispatch();
    const mutating = useAppSelector((state) => state.folders.mutating);
    const [error, setError] = useState<string | null>(null);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            setError(null);
        }
        onOpenChange(isOpen);
    };

    const handleDelete = async () => {
        if (mutating) return;
        setError(null);

        try {
            await dispatch(deleteFolderThunk(folder.id)).unwrap();
            onOpenChange(false);
            onDeleted?.();
        } catch (err) {
            const message =
                typeof err === "string"
                    ? err
                    : err instanceof Error
                        ? err.message
                        : "Failed to delete folder.";
            setError(message);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">Delete folder</DialogTitle>
                    <DialogDescription className="text-muted-foreground text-sm">
                        Are you sure you want to delete{" "}
                        <span className="font-semibold text-foreground">{folder.name}</span>?
                        This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

                {error && <p className="text-xs text-destructive">{error}</p>}

                <div className="flex justify-end gap-3 pt-4">
                    <DialogClose
                        disabled={mutating}
                        className="cursor-pointer rounded-md border border-border bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                    >
                        Cancel
                    </DialogClose>
                    <button
                        type="button"
                        disabled={mutating}
                        onClick={handleDelete}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
                    >
                        {mutating ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            "Delete"
                        )}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DeleteFolderDialog;