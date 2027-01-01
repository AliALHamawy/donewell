import { configureStore } from "@reduxjs/toolkit";
import viewReducer from "./slices/viewSlice";
import foldersReducer from "./slices/foldersSlice";
export const store = configureStore({
    reducer: {
        view: viewReducer,
        folders: foldersReducer,
    }
})

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;