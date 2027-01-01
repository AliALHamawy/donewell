import { Plus } from 'lucide-react';
import React from 'react'

const AddFolderBtn = () => {
    return (
        <button
            // onClick={onOpenForm}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&amp;_svg]:pointer-events-none [&amp;_svg]:size-4 [&amp;_svg]:shrink-0 bg-primary text-primary-foreground shadow hover:bg-primary/90 py-2 h-11 shrink-0 px-5"
        >
            <Plus className="size-4" />
            <span className="hidden sm:inline">New Folder</span>
        </button>
    )
}

export default AddFolderBtn