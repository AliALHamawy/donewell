"use client";

import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setView } from "@/store/slices/viewSlice";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const Toggler = () => {
    const activeView = useAppSelector((state) => state.view.activeView);
    const dispatch = useAppDispatch();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const handleSwitch = (view: "tasks" | "notes") => {
        dispatch(setView(view));

        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", view);
        params.delete("tap");

        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    };

    return (
        <div className="flex rounded-lg bg-muted p-1 gap-px w-fit" aria-label="Task filters">
            <button
                type="button"
                onClick={() => handleSwitch("tasks")}
                className={cn(
                    "inline-flex items-center justify-center whitespace-nowrap font-medium cursor-pointer transition-colors h-8 rounded-md px-3 text-xs",
                    activeView === "tasks"
                        ? "bg-card/60 text-secondary-foreground shadow-sm"
                        : "hover:bg-accent hover:text-accent-foreground"
                )}
            >
                Tasks
            </button>
            <button
                type="button"
                onClick={() => handleSwitch("notes")}
                className={cn(
                    "inline-flex items-center justify-center whitespace-nowrap font-medium cursor-pointer transition-colors h-8 rounded-md px-3 text-xs",
                    activeView === "notes"
                        ? "bg-card/60 text-secondary-foreground shadow-sm"
                        : "hover:bg-accent hover:text-accent-foreground"
                )}
            >
                Notes
            </button>
        </div>
    );
};

export default Toggler;