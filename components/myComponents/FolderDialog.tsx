"use client";

import { useEffect, useState } from "react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createFolderThunk, updateFolderThunk } from "@/store/slices/foldersSlice";
import { FOLDER_ACCENT_COLORS, getFolderAccent } from "@/lib/folders";
import type { FolderWithCounts } from "@/types/folders";

interface FolderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    folderToEdit?: FolderWithCounts | null;
    onSaved?: (folder?: FolderWithCounts) => void;
}

const FolderDialog = ({
    open,
    onOpenChange,
    folderToEdit,
    onSaved,
}: FolderDialogProps) => {
    const dispatch = useAppDispatch();
    const mutating = useAppSelector((state) => state.folders.mutating);

    const [name, setName] = useState("");
    const [color, setColor] = useState<string>(FOLDER_ACCENT_COLORS[0].value);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;

        if (folderToEdit) {
            setName(folderToEdit.name || "");
            setColor(getFolderAccent(folderToEdit.color).value);
        } else {
            setName("");
            setColor(FOLDER_ACCENT_COLORS[0].value);
        }
        setError(null);
    }, [open, folderToEdit]);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            setError(null);
        }
        onOpenChange(isOpen);
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Please enter a folder name.");
            return;
        }

        setError(null);

        try {
            if (folderToEdit) {
                const updated = await dispatch(
                    updateFolderThunk({
                        folderId: folderToEdit.id,
                        input: { name: trimmedName, color },
                    })
                ).unwrap();
                onOpenChange(false);
                onSaved?.(updated);
            } else {
                const created = await dispatch(
                    createFolderThunk({ name: trimmedName, color })
                ).unwrap();
                onOpenChange(false);
                onSaved?.(created);
            }
        } catch (err) {
            const message =
                typeof err === "string"
                    ? err
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong.";
            setError(message);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-[425px] bg-card border-2 border-border">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">
                        {folderToEdit ? "Edit folder" : "New folder"}
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground text-sm">
                        Give this folder a name and an optional color accent.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {error && <p className="text-xs text-rose-400">{error}</p>}

                    <input
                        type="text"
                        placeholder="Folder name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoFocus
                        className="w-full rounded-md border border-emerald-500/50 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />

                    <div className="space-y-2">
                        <p className="text-xs font-medium text-foreground">
                            Color accent{" "}
                            <span className="font-normal text-muted-foreground">
                                (optional)
                            </span>
                        </p>

                        <div className="flex items-center gap-3">
                            {FOLDER_ACCENT_COLORS.map((item) => {
                                const isSelected = color === item.value;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        aria-label={item.label}
                                        aria-pressed={isSelected}
                                        onClick={() => setColor(item.value)}
                                        className={`size-7 cursor-pointer rounded-full transition-all ${item.swatchClass} ${isSelected
                                                ? "ring-2 ring-emerald-400 ring-offset-2 ring-offset-card scale-105"
                                                : "opacity-85 hover:opacity-100"
                                            }`}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <DialogClose
                            disabled={mutating}
                            className="cursor-pointer rounded-md border border-border bg-transparent px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </DialogClose>
                        <button
                            type="submit"
                            disabled={mutating || !name.trim()}
                            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {mutating ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    {folderToEdit ? "Saving..." : "Creating..."}
                                </>
                            ) : folderToEdit ? (
                                "Save changes"
                            ) : (
                                "Create folder"
                            )}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default FolderDialog;