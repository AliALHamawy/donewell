import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
    createFolder,
    deleteFolder,
    listFoldersWithCounts,
    updateFolder,
} from "@/lib/folders";
import type {
    CreateFolderInput,
    FolderWithCounts,
    UpdateFolderInput,
} from "@/types/folders";

interface FoldersState {
    items: FolderWithCounts[];
    status: "idle" | "loading" | "succeeded" | "failed";
    error: string | null;
    mutating: boolean;
}

const initialState: FoldersState = {
    items: [],
    status: "idle",
    error: null,
    mutating: false,
};

function getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) return error.message;
    if (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof (error as { message?: unknown }).message === "string"
    ) {
        return (error as { message: string }).message;
    }
    return fallback;
}

export const fetchFolders = createAsyncThunk<
    FolderWithCounts[],
    void,
    { rejectValue: string }
>("folders/fetchFolders", async (_, { rejectWithValue }) => {
    try {
        return await listFoldersWithCounts();
    } catch (error) {
        return rejectWithValue(getErrorMessage(error, "Failed to load folders."));
    }
});

export const createFolderThunk = createAsyncThunk<
    FolderWithCounts,
    CreateFolderInput,
    { rejectValue: string }
>("folders/createFolder", async (input, { rejectWithValue }) => {
    try {
        const folder = await createFolder(input);
        return {
            ...folder,
            tasks_count: 0,
            notes_count: 0,
        };
    } catch (error) {
        return rejectWithValue(getErrorMessage(error, "Failed to create folder."));
    }
});

export const updateFolderThunk = createAsyncThunk<
    FolderWithCounts,
    { folderId: string; input: UpdateFolderInput },
    { rejectValue: string }
>("folders/updateFolder", async ({ folderId, input }, { rejectWithValue }) => {
    try {
        const updated = await updateFolder(folderId, input);
        return {
            ...updated,
            tasks_count: 0,
            notes_count: 0,
        };
    } catch (error) {
        return rejectWithValue(getErrorMessage(error, "Failed to update folder."));
    }
});

export const deleteFolderThunk = createAsyncThunk<
    string,
    string,
    { rejectValue: string }
>("folders/deleteFolder", async (folderId, { rejectWithValue }) => {
    try {
        await deleteFolder(folderId);
        return folderId;
    } catch (error) {
        return rejectWithValue(getErrorMessage(error, "Failed to delete folder."));
    }
});

export const foldersSlice = createSlice({
    name: "folders",
    initialState,
    reducers: {
        clearFolders: (state) => {
            state.items = [];
            state.status = "idle";
            state.error = null;
        },
        adjustFolderCount: (
            state,
            action: PayloadAction<{
                folderId: string;
                kind: "tasks" | "notes";
                delta: number;
            }>
        ) => {
            const target = state.items.find((f) => f.id === action.payload.folderId);
            if (!target) return;

            if (action.payload.kind === "tasks") {
                target.tasks_count = Math.max(0, target.tasks_count + action.payload.delta);
            } else {
                target.notes_count = Math.max(0, target.notes_count + action.payload.delta);
            }
        },
    },
    extraReducers: (builder) => {
        builder
            // fetchFolders
            .addCase(fetchFolders.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchFolders.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.items = sortFolders(action.payload);
            })
            .addCase(fetchFolders.rejected, (state, action) => {
                state.status = "failed";
                state.error = action.payload ?? "Failed to load folders.";
            })
            // createFolderThunk
            .addCase(createFolderThunk.pending, (state) => {
                state.mutating = true;
                state.error = null;
            })
            .addCase(createFolderThunk.fulfilled, (state, action) => {
                state.mutating = false;
                state.items = sortFolders([action.payload, ...state.items]);
            })
            .addCase(createFolderThunk.rejected, (state, action) => {
                state.mutating = false;
                state.error = action.payload ?? "Failed to create folder.";
            })
            // updateFolderThunk
            .addCase(updateFolderThunk.pending, (state) => {
                state.mutating = true;
                state.error = null;
            })
            .addCase(updateFolderThunk.fulfilled, (state, action) => {
                state.mutating = false;
                const nextItems = state.items.map((folder) =>
                    folder.id === action.payload.id
                        ? {
                            ...action.payload,
                            tasks_count: folder.tasks_count,
                            notes_count: folder.notes_count,
                        }
                        : folder
                );
                state.items = sortFolders(nextItems);
            })
            .addCase(updateFolderThunk.rejected, (state, action) => {
                state.mutating = false;
                state.error = action.payload ?? "Failed to update folder.";
            })
            // deleteFolderThunk
            .addCase(deleteFolderThunk.pending, (state) => {
                state.mutating = true;
                state.error = null;
            })
            .addCase(deleteFolderThunk.fulfilled, (state, action) => {
                state.mutating = false;
                state.items = state.items.filter((f) => f.id !== action.payload);
            })
            .addCase(deleteFolderThunk.rejected, (state, action) => {
                state.mutating = false;
                state.error = action.payload ?? "Failed to delete folder.";
            });
    },
});

const sortFolders = (list: FolderWithCounts[]): FolderWithCounts[] =>
    [...list].sort((a, b) => {
        if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
            return a.is_pinned ? -1 : 1;
        }
        if (Boolean(a.is_default) !== Boolean(b.is_default)) {
            return a.is_default ? -1 : 1;
        }
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

export const { clearFolders, adjustFolderCount } = foldersSlice.actions;
export default foldersSlice.reducer;