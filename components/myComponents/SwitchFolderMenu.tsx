"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Folder } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchFolders } from "@/store/slices/foldersSlice";
import { getFolderAccent } from "@/lib/folders";
import { cn } from "@/lib/utils";

interface SwitchFolderMenuProps {
    currentFolderId: string;
    className?: string;
}

export default function SwitchFolderMenu({
    currentFolderId,
    className,
}: SwitchFolderMenuProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const dispatch = useAppDispatch();

    const { items: folders, status } = useAppSelector((state) => state.folders);

    useEffect(() => {
        if (status === "idle") {
            dispatch(fetchFolders());
        }
    }, [dispatch, status]);

    const handleSelectFolder = (folderId: string) => {
        if (folderId === currentFolderId) return;

        const params = new URLSearchParams(searchParams.toString());
        params.set("folder", folderId);

        const rawTab = params.get("tab") ?? params.get("tap");
        const activeTab = rawTab === "notes" ? "notes" : "tasks";
        params.set("tab", activeTab);
        params.delete("tap");

        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    };

    const isLoading = status === "idle" || status === "loading";

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-border bg-card px-2 sm:px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    className
                )}
            >
                <Folder className="size-3.5 text-muted-foreground" />
                <span>Switch folder</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                className="min-w-56 rounded-md border-border bg-card p-1.5 shadow-lg"
            >
                {isLoading && folders.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                        Loading folders...
                    </div>
                ) : folders.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                        No folders available
                    </div>
                ) : (
                    folders.map((folder) => {
                        const isActive = folder.id === currentFolderId;
                        const accent = getFolderAccent(folder.color);
                        const dotClass =
                            (accent as { dotClass?: string; solidBgClass?: string })
                                .dotClass ??
                            (accent as { solidBgClass?: string }).solidBgClass ??
                            "bg-primary";

                        return (
                            <DropdownMenuItem
                                key={folder.id}
                                onClick={() => handleSelectFolder(folder.id)}
                                className={cn(
                                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-1 text-sm",
                                    isActive && "bg-muted/50 font-medium"
                                )}
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                        className={`inline-block size-2.5 shrink-0 rounded-full ${accent.textClass.replace(
                                            "text-",
                                            "bg-"
                                        )}`}
                                    />
                                    <span className="truncate">{folder.name}</span>
                                </div>

                                {isActive && (
                                    <Check className="size-4 shrink-0 text-foreground" />
                                )}
                            </DropdownMenuItem>
                        );
                    })
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}