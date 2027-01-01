import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface ViewState {
    activeView: 'tasks' | 'notes';
    activeFolderId?: string | null;
}

const initialState: ViewState = {
    activeView: 'tasks',
    activeFolderId: null,
}

export const viewSlice = createSlice({
    name: 'view',
    initialState,
    reducers: {
        setInitialView:(state, action: PayloadAction<"tasks" | "notes">) => {
            state.activeView = action.payload;
        },
        setView: (state, action: PayloadAction<'tasks' | 'notes'>) => {
            state.activeView = action.payload;
        },
        setActiveFolderId: (state, action: PayloadAction<string | null>) => {
            state.activeFolderId = action.payload;
        },
    }
})

export const { setInitialView, setView, setActiveFolderId } = viewSlice.actions;
export default viewSlice.reducer;