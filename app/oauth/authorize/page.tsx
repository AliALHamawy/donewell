"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import Logo from "@/components/myComponents/Logo";

function AuthorizeContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const clientId = searchParams.get("client_id") || "";
    const redirectUri = searchParams.get("redirect_uri") || "";
    const state = searchParams.get("state") || "";
    const codeChallenge = searchParams.get("code_challenge") || "";
    const codeChallengeMethod = searchParams.get("code_challenge_method") || "";

    useEffect(() => {
        async function checkUser() {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.user) {
                const returnTo = encodeURIComponent(window.location.href);
                router.replace(`/auth?next=${returnTo}`);
                return;
            }

            setUserEmail(session.user.email ?? "Authenticated User");
            setCheckingAuth(false);
        }

        checkUser();
    }, [router]);

    const handleApprove = async () => {
        setSubmitting(true);
        setError(null);

        try {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                setError("Session expired. Please sign in again.");
                setSubmitting(false);
                return;
            }

            const res = await fetch("/api/oauth/authorize", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    client_id: clientId,
                    redirect_uri: redirectUri,
                    state,
                    code_challenge: codeChallenge,
                    code_challenge_method: codeChallengeMethod,
                }),
            });

            const data = await res.json();

            if (!res.ok || !data.redirect_to) {
                setError(data.error || "Failed to authorize connection.");
                setSubmitting(false);
                return;
            }

            window.location.href = data.redirect_to;
        } catch (err: any) {
            setError(err.message || "Something went wrong.");
            setSubmitting(false);
        }
    };

    const handleDeny = () => {
        if (!redirectUri) {
            router.replace("/");
            return;
        }
        const callbackUrl = new URL(redirectUri);
        callbackUrl.searchParams.set("error", "access_denied");
        if (state) callbackUrl.searchParams.set("state", state);
        window.location.href = callbackUrl.toString();
    };

    if (checkingAuth) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="size-6 animate-spin text-emerald-500" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-card p-6 shadow-xl">
                <div className="flex items-center justify-between">
                    <Logo />
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                        <ShieldCheck className="size-3.5" />
                        OAuth 2.0
                    </span>
                </div>

                <div className="space-y-1.5">
                    <h1 className="text-xl font-bold text-foreground">
                        Connect AI Assistant
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        An external AI assistant is requesting access to your Donewell
                        account (<span className="font-medium text-foreground">{userEmail}</span>).
                    </p>
                </div>

                <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3.5 text-xs">
                    <p className="font-medium text-foreground">Permissions requested:</p>
                    <ul className="space-y-1.5 text-muted-foreground">
                        <li className="flex items-center gap-2">
                            <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                            Read, create, update, and delete your tasks
                        </li>
                        <li className="flex items-center gap-2">
                            <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                            Read, create, update, and delete your notes
                        </li>
                    </ul>
                </div>

                {error && (
                    <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-400">
                        {error}
                    </p>
                )}

                <div className="flex gap-3 pt-1">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={handleDeny}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-transparent px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
                    >
                        <XCircle className="size-4" />
                        Deny
                    </button>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={handleApprove}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-black hover:bg-emerald-600 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Connecting...
                            </>
                        ) : (
                            "Allow Access"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function OAuthAuthorizePage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-background">
                    <Loader2 className="size-6 animate-spin text-emerald-500" />
                </div>
            }
        >
            <AuthorizeContent />
        </Suspense>
    );
}