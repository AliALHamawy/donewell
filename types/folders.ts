export type FolderAccentColor =
    | "#10b981" // Emerald
    | "#0ea5e9" // Sky
    | "#a855f7" // Purple
    | "#f59e0b"; // Amber

export interface Folder {
    id: string;
    user_id: string;
    name: string;
    slug: string;
    color: string;
    is_default: boolean;
    is_pinned: boolean;
    created_at: string;
    updated_at: string;
}

export interface FolderWithCounts extends Folder {
    tasks_count: number;
    notes_count: number;
}

export interface CreateFolderInput {
    name: string;
    color?: FolderAccentColor | string;
    is_pinned?: boolean;
}

export interface UpdateFolderInput {
    name?: string;
    color?: FolderAccentColor | string;
    is_pinned?: boolean;
}