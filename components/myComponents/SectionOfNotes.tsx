"use client";

import { useCallback, useEffect, useState } from "react";
import TaskHeading from "@/components/myComponents/TaskHeading";
import NoteSearchAdd from "@/components/myComponents/NoteSearchAdd";
import Notes from "@/components/myComponents/Notes";
import NoNote from "@/components/myComponents/NoNote";
import AddNoteDialog from "./AddNoteDialog";
import { deleteNote, getNotes } from "@/app/actions/notes";
import { toast } from "../ui/toast";
import { useAppDispatch } from "@/store/hooks";
import { adjustFolderCount } from "@/store/slices/foldersSlice";

interface SectionOfNotesProps {
    folderId?: string;
}

const SectionOfNotes = ({ folderId }: SectionOfNotesProps) => {
    const dispatch = useAppDispatch();

    const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
    const [notesList, setNotesList] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [searchQuery, setSearchQuery] = useState<string>("");

    const fetchNotes = useCallback(async () => {
        setLoading(true);
        const res = await getNotes();
        if (res && res.notes) {
            const list = folderId
                ? res.notes.filter((note: any) => note.folder_id === folderId)
                : res.notes;
            setNotesList(list);
        }
        setLoading(false);
    }, [folderId]);

    useEffect(() => {
        fetchNotes();
    }, [fetchNotes]);

    const handleNoteAdded = (newNote: any) => {
        if (newNote) {
            if (!folderId || !newNote.folder_id || newNote.folder_id === folderId) {
                setNotesList((prevNotes) => [newNote, ...prevNotes]);
            }
            const targetFolderId = newNote.folder_id ?? folderId;
            if (targetFolderId) {
                dispatch(
                    adjustFolderCount({
                        folderId: targetFolderId,
                        kind: "notes",
                        delta: 1,
                    })
                );
            }
        } else {
            fetchNotes();
        }
    };

    const handleNoteUpdated = (updatedNote: any) => {
        if (updatedNote) {
            setNotesList((prevNotes) =>
                prevNotes.map((note) =>
                    note.id === updatedNote.id ? updatedNote : note
                )
            );
        } else {
            fetchNotes();
        }
    };

    const handleNoteDelete = async (id: string) => {
        const targetNote = notesList.find((note) => note.id === id);
        const targetFolderId = targetNote?.folder_id ?? folderId;

        setNotesList((prevNotes) => prevNotes.filter((note) => note.id !== id));
        if (targetFolderId) {
            dispatch(
                adjustFolderCount({
                    folderId: targetFolderId,
                    kind: "notes",
                    delta: -1,
                })
            );
        }

        const result = await deleteNote(id);
        if (result?.error) {
            console.error(result.error);
            fetchNotes();
            if (targetFolderId) {
                dispatch(
                    adjustFolderCount({
                        folderId: targetFolderId,
                        kind: "notes",
                        delta: 1,
                    })
                );
            }
            toast.add({
                type: "error",
                title: "Error deleting note",
                description: "An error occurred while deleting the note.",
            });
        } else {
            toast.add({
                type: "info",
                title: "Note deleted",
                description: "The note has been permanently removed.",
            });
        }
    };

    const filteredNotes = notesList.filter((note) => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return true;

        const titleMatch = note.title
            ? note.title.toLowerCase().includes(query)
            : false;
        const contentMatch = note.content
            ? note.content.toLowerCase().includes(query)
            : false;

        return titleMatch || contentMatch;
    });

    return (
        <>
            <TaskHeading
                title="MY NOTES"
                subtitle="Keep your thoughts."
                description="Quick notes, always within reach."
            />
            <NoteSearchAdd
                onOpenForm={() => setIsAddOpen(true)}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
            />
            <AddNoteDialog
                open={isAddOpen}
                onOpenChange={setIsAddOpen}
                folderId={folderId}
                onNoteAdded={handleNoteAdded}
            />

            {loading && notesList.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">
                    Loading notes...
                </div>
            ) : filteredNotes.length > 0 ? (
                <Notes
                    notes={filteredNotes}
                    onDelete={handleNoteDelete}
                    onNoteUpdated={handleNoteUpdated}
                />
            ) : (
                <NoNote />
            )}
        </>
    );
};

export default SectionOfNotes;