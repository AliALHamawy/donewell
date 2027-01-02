import { supabase } from "@/lib/supabaseClient";

export async function getNotes() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { notes: [], error: "You must be logged in" };

    const { data: notes, error } = await supabase
        .from("notes")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        return { notes: [], error: error.message };
    }

    return { notes, error: null };
}

export async function createNote(formData: FormData) {
    const title = formData.get("title") as string | null;
    const content = formData.get("content") as string | null;
    const rawFolderId = formData.get("folder_id");
    const folderId =
        typeof rawFolderId === "string" && rawFolderId.trim() !== ""
            ? rawFolderId.trim()
            : null;

    if (!content || content.trim() === "") {
        return { error: "Please write content for the note" };
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        return { error: "You must be logged in to add a note" };
    }

    const { data: note, error } = await supabase
        .from("notes")
        .insert([
            {
                title: title && title.trim() !== "" ? title.trim() : null,
                content: content.trim(),
                folder_id: folderId,
                user_id: user.id,
            },
        ])
        .select("*")
        .single();

    if (error) {
        return { error: error.message };
    }

    return { success: true, note };
}

export async function deleteNote(id: string) {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        return { error: "You must be logged in to delete a note" };
    }

    const { error } = await supabase
        .from("notes")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

    if (error) {
        return { error: error.message };
    }

    return { success: true };
}

export async function updateNote(id: string, formData: FormData) {
    const title = formData.get("title") as string | null;
    const content = formData.get("content") as string | null;
    const hasFolderId = formData.has("folder_id");
    const rawFolderId = formData.get("folder_id");
    const folderId =
        typeof rawFolderId === "string" && rawFolderId.trim() !== ""
            ? rawFolderId.trim()
            : null;

    if (!content || content.trim() === "") {
        return { error: "Please write content for the note" };
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        return { error: "You must be logged in to update a note" };
    }

    const updatePayload: {
        title: string | null;
        content: string;
        folder_id?: string | null;
    } = {
        title: title && title.trim() !== "" ? title.trim() : null,
        content: content.trim(),
    };

    if (hasFolderId) {
        updatePayload.folder_id = folderId;
    }

    const { data: note, error } = await supabase
        .from("notes")
        .update(updatePayload)
        .eq("id", id)
        .eq("user_id", user.id)
        .select("*")
        .single();

    if (error) {
        return { error: error.message };
    }

    return { success: true, note };
}