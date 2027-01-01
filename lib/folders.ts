import { supabase } from "@/lib/supabaseClient";

import type {
    CreateFolderInput,
    Folder,
    FolderWithCounts,
    UpdateFolderInput,
} from "@/types/folders";

export const FOLDER_ACCENT_COLORS = [
    {
        key: "emerald",
        label: "Emerald",
        value: "emerald",
        legacyHex: "#10b981",
        textClass: "text-folder-emerald",
        bgSoftClass: "bg-folder-emerald/12",
        borderSoftClass: "border-folder-emerald/30",
        swatchClass: "bg-folder-emerald",
    },
    {
        key: "sky",
        label: "Sky",
        value: "sky",
        legacyHex: "#0ea5e9",
        textClass: "text-folder-sky",
        bgSoftClass: "bg-folder-sky/12",
        borderSoftClass: "border-folder-sky/30",
        swatchClass: "bg-folder-sky",
    },
    {
        key: "purple",
        label: "Purple",
        value: "purple",
        legacyHex: "#a855f7",
        textClass: "text-folder-purple",
        bgSoftClass: "bg-folder-purple/12",
        borderSoftClass: "border-folder-purple/30",
        swatchClass: "bg-folder-purple",
    },
    {
        key: "amber",
        label: "Amber",
        value: "amber",
        legacyHex: "#f59e0b",
        textClass: "text-folder-amber",
        bgSoftClass: "bg-folder-amber/12",
        borderSoftClass: "border-folder-amber/30",
        swatchClass: "bg-folder-amber",
    },
] as const;

export type FolderAccentKey = (typeof FOLDER_ACCENT_COLORS)[number]["key"];

export const getFolderAccent = (color?: string | null) => {
    const normalized = (color ?? "").trim().toLowerCase();
    return (
        FOLDER_ACCENT_COLORS.find(
            (item) => item.value === normalized || item.legacyHex === normalized
        ) ?? FOLDER_ACCENT_COLORS[0]
    );
};

export const slugifyFolderName = (name: string): string => {
    const base = name
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "");

    return base || "folder";
};

const getCurrentUserId = async (): Promise<string> => {
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user) {
        throw new Error("You must be signed in to manage folders.");
    }

    return user.id;
};

export const listFoldersWithCounts = async (): Promise<FolderWithCounts[]> => {
    const userId = await getCurrentUserId();

    const [foldersRes, tasksRes, notesRes] = await Promise.all([
        supabase
            .from("folders")
            .select("*")
            .eq("user_id", userId)
            .order("is_pinned", { ascending: false })
            .order("is_default", { ascending: false })
            .order("updated_at", { ascending: false }),
        supabase.from("tasks").select("folder_id").eq("user_id", userId),
        supabase.from("notes").select("folder_id").eq("user_id", userId),
    ]);

    if (foldersRes.error) throw foldersRes.error;
    if (tasksRes.error) throw tasksRes.error;
    if (notesRes.error) throw notesRes.error;

    const taskCounts = new Map<string, number>();
    for (const row of tasksRes.data ?? []) {
        if (!row.folder_id) continue;
        taskCounts.set(row.folder_id, (taskCounts.get(row.folder_id) ?? 0) + 1);
    }

    const noteCounts = new Map<string, number>();
    for (const row of notesRes.data ?? []) {
        if (!row.folder_id) continue;
        noteCounts.set(row.folder_id, (noteCounts.get(row.folder_id) ?? 0) + 1);
    }

    return (foldersRes.data ?? []).map((folder: Folder) => ({
        ...folder,
        is_pinned: Boolean(folder.is_pinned),
        tasks_count: taskCounts.get(folder.id) ?? 0,
        notes_count: noteCounts.get(folder.id) ?? 0,
    }));
};

export const createFolder = async (input: CreateFolderInput): Promise<Folder> => {
    const userId = await getCurrentUserId();
    const cleanName = input.name.trim();

    if (!cleanName) {
        throw new Error("Folder name cannot be empty.");
    }

    const baseSlug = slugifyFolderName(cleanName);
    const color = getFolderAccent(input.color).value;
    const isPinned = Boolean(input.is_pinned);

    let { data, error } = await supabase
        .from("folders")
        .insert({
            user_id: userId,
            name: cleanName,
            slug: baseSlug,
            color,
            is_default: false,
            is_pinned: isPinned,
        })
        .select("*")
        .single();

    if (error?.code === "23505") {
        const suffix = Math.random().toString(36).slice(2, 6);
        const retry = await supabase
            .from("folders")
            .insert({
                user_id: userId,
                name: cleanName,
                slug: `${baseSlug}-${suffix}`,
                color,
                is_default: false,
                is_pinned: isPinned,
            })
            .select("*")
            .single();

        data = retry.data;
        error = retry.error;
    }

    if (error) throw error;
    return data as Folder;
};

export const updateFolder = async (
    folderId: string,
    input: UpdateFolderInput
): Promise<Folder> => {
    const userId = await getCurrentUserId();
    const updates: Record<string, unknown> = {};

    if (typeof input.name === "string") {
        const cleanName = input.name.trim();
        if (!cleanName) {
            throw new Error("Folder name cannot be empty.");
        }
        updates.name = cleanName;
    }

    if (typeof input.color === "string" && input.color.trim()) {
        updates.color = getFolderAccent(input.color).value;
    }

    if (typeof input.is_pinned === "boolean") {
        updates.is_pinned = input.is_pinned;
    }

    if (Object.keys(updates).length === 0) {
        throw new Error("No valid folder updates provided.");
    }

    const { data, error } = await supabase
        .from("folders")
        .update(updates)
        .eq("id", folderId)
        .eq("user_id", userId)
        .select("*")
        .single();

    if (error) throw error;
    return data as Folder;
};

export const deleteFolder = async (folderId: string): Promise<void> => {
    const userId = await getCurrentUserId();

    const { error } = await supabase
        .from("folders")
        .delete()
        .eq("id", folderId)
        .eq("user_id", userId);

    if (error) throw error;
};

export const formatFolderUpdatedLabel = (isoDate: string): string => {
    const time = new Date(isoDate).getTime();
    if (Number.isNaN(time)) return "Updated recently";

    const diffSeconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
    if (diffSeconds < 60) return "Updated just now";

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `Updated ${diffMinutes}m`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Updated ${diffHours}h`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `Updated ${diffDays}d`;

    return `Updated ${new Date(time).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    })}`;
};