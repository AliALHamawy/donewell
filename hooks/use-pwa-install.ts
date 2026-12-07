"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function usePwaInstall() {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstalled, setIsInstalled] = useState(true); // نبدأ بـ true لتجنب وميض الزر عند التحميل
    const [isIOS, setIsIOS] = useState(false);

    useEffect(() => {
        // 1. التحقق هل التطبيق مفتوح بوضع مستقل (Standalone)
        const isStandalone =
            window.matchMedia("(display-mode: standalone)").matches ||
            (window.navigator as any).standalone === true;

        if (isStandalone) {
            setIsInstalled(true);
            return;
        }

        setIsInstalled(false);

        // 2. التحقق هل الجهاز iOS
        const userAgent = window.navigator.userAgent.toLowerCase();
        const iosDevice = /iphone|ipad|ipod/.test(userAgent);
        setIsIOS(iosDevice);

        // 3. التقاط حدث التثبيت على Android و Desktop
        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        // 4. إخفاء الزر فور اكتمال التثبيت
        const handleAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);

        // مراقبة تغير وضع العرض لحظياً
        const mediaQuery = window.matchMedia("(display-mode: standalone)");
        const handleDisplayChange = (e: MediaQueryListEvent) => {
            if (e.matches) setIsInstalled(true);
        };
        mediaQuery.addEventListener("change", handleDisplayChange);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
            mediaQuery.removeEventListener("change", handleDisplayChange);
        };
    }, []);

    const triggerInstall = async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === "accepted") {
                setIsInstalled(true);
            }
            setDeferredPrompt(null);
            return "prompted";
        }
        if (isIOS) {
            return "ios";
        }
        return "unsupported";
    };

    // يظهر الزر فقط إذا لم يكن مثبتاً وكان المتصفح يدعم التثبيت أو كان iOS
    const canShowInstallButton = !isInstalled && (Boolean(deferredPrompt) || isIOS);

    return { canShowInstallButton, triggerInstall };
}