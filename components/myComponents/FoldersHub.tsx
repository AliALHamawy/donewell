"use client";

import { useEffect, useState } from "react";
import TaskHeading from "./TaskHeading";
import NoFolders from "./NoFolders";
import FolderCard from "./FolderCard";
import AddFolderBtn from "./AddFolderBtn";
import FolderDialog from "./FolderDialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchFolders } from "@/store/slices/foldersSlice";
import type { FolderWithCounts } from "@/types/folders";
import { LayoutGroup, motion } from "motion/react";

const FoldersHub = () => {
    const dispatch = useAppDispatch();
    const { items: folders, status } = useAppSelector((state) => state.folders);

    const [editingFolder, setEditingFolder] = useState<FolderWithCounts | null>(null);

    useEffect(() => {
        if (status === "idle") {
            dispatch(fetchFolders());
        }
    }, [dispatch, status]);

    const isLoading = status === "idle" || status === "loading";

    return (
        <>
            <div className="w-full flex flex-col gap-15">
                <div className="w-full flex justify-between items-end flex-col sm:flex-row gap-2">
                    <TaskHeading
                        title="YOUR WORKSPACE"
                        subtitle="Everything, in its place."
                        description="Group your tasks and notes into folders, then focus on one thing at a time."
                    />
                    <AddFolderBtn />
                </div>

                {isLoading ? (
                    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {[0, 1, 2].map((item) => (
                            <div
                                key={item}
                                className="h-36 animate-pulse rounded-xl border border-border bg-card/50"
                            />
                        ))}
                    </div>
                ) : folders.length === 0 ? (
                    <NoFolders />
                ) : (
                    <LayoutGroup>
                        <motion.div
                            layout
                            className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {folders.map((folder) => (
                                <motion.div
                                    key={folder.id}
                                    layout="position"
                                    transition={{
                                        layout: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                                    }}
                                >
                                    <FolderCard folder={folder} />
                                </motion.div>
                            ))}
                        </motion.div>
                    </LayoutGroup>
                )}
            </div>

            <FolderDialog
                open={Boolean(editingFolder)}
                onOpenChange={(open) => {
                    if (!open) setEditingFolder(null);
                }}
                folderToEdit={editingFolder}
            />
        </>
    );
};

export default FoldersHub;