"use client";

import { Download } from "lucide-react";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { toast } from "@/components/ui/toast"; // تأكد من مطابقة مسار ملف التوست لديك

export function InstallAppButton() {
    const { canShowInstallButton, triggerInstall } = usePwaInstall();

    if (!canShowInstallButton) return null;

    const handleInstallClick = async () => {
        const result = await triggerInstall();
        if (result === "ios") {
            toast.add({
                type: "info",
                title: "Install Donewell",
                description: "Tap the Share button in Safari, then select 'Add to Home Screen'.",
            });
        }
    };

    return (
        <button
            onClick={handleInstallClick}
            title="Install App"
            aria-label="Install Donewell App"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/20"
        >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Install</span>
        </button>
    );
}