import { supabase } from "@/lib/supabaseClient";

import type {
    CreateFolderInput,
    Folder,
    FolderWithCounts,
    UpdateFolderInput,
} from "@/types/folders";

export const FOLDER_ACCENT_COLORS = [
    { label: "Emerald", value: "#10b981" },
    { label: "Sky", value: "#0ea5e9" },
    { label: "Purple", value: "#a855f7" },
    { label: "Amber", value: "#f59e0b" },
] as const;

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
    const color = input.color ?? FOLDER_ACCENT_COLORS[0].value;

    let { data, error } = await supabase
        .from("folders")
        .insert({
            user_id: userId,
            name: cleanName,
            slug: baseSlug,
            color,
            is_default: false,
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
        updates.color = input.color.trim();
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