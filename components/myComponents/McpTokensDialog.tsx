"use client";

import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogClose,
} from "@/components/ui/dialog";
import {
    Check,
    Copy,
    KeyRound,
    Loader2,
    Plus,
    Terminal,
    Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "@/components/ui/toast";

interface McpTokenItem {
    id: string;
    name: string;
    token_prefix: string;
    last_used_at: string | null;
    created_at: string;
}

interface McpTokensDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

async function sha256Hex(text: string): Promise<string> {
    const encoder = new TextEncoder();
    const buffer = await crypto.subtle.digest("SHA-256", encoder.encode(text));
    return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

function createRandomToken(): string {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    return `dw_mcp_${hex}`;
}

const McpTokensDialog = ({ open, onOpenChange }: McpTokensDialogProps) => {
    const [tokens, setTokens] = useState<McpTokenItem[]>([]);
    const [label, setLabel] = useState<string>("");
    const [newlyCreatedToken, setNewlyCreatedToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isCreating, setIsCreating] = useState<boolean>(false);
    const [revokingId, setRevokingId] = useState<string | null>(null);
    const [copiedType, setCopiedType] = useState<"url" | "token" | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mcpEndpoint =
        typeof window !== "undefined"
            ? `${window.location.origin}/api/mcp`
            : "https://donewell-task.vercel.app/api/mcp";

    const fetchTokens = async () => {
        setIsLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
            .from("mcp_tokens")
            .select("id, name, token_prefix, last_used_at, created_at")
            .order("created_at", { ascending: false });

        setIsLoading(false);

        if (fetchError) {
            setError(fetchError.message);
            return;
        }

        setTokens(data ?? []);
    };

    useEffect(() => {
        if (open) {
            setNewlyCreatedToken(null);
            setLabel("");
            setError(null);
            fetchTokens();
        }
    }, [open]);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            setError(null);
        }
        onOpenChange(isOpen);
    };

    const handleCreateToken = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);
        setError(null);

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                setError("You must be signed in to generate an MCP token.");
                setIsCreating(false);
                return;
            }

            const plainToken = createRandomToken();
            const tokenHash = await sha256Hex(plainToken);
            const tokenPrefix = `${plainToken.slice(0, 14)}...`;
            const keyName = label.trim() || "AI Assistant";

            const { error: insertError } = await supabase.from("mcp_tokens").insert({
                user_id: user.id,
                name: keyName,
                token_hash: tokenHash,
                token_prefix: tokenPrefix,
            });

            if (insertError) {
                throw insertError;
            }

            setNewlyCreatedToken(plainToken);
            setLabel("");
            await fetchTokens();

            toast.add({
                type: "success",
                title: "MCP Token Created",
                description: "Copy your token now. It will not be shown again.",
            });
        } catch (err: any) {
            setError(err.message || "Failed to generate token.");
        } finally {
            setIsCreating(false);
        }
    };

    const handleRevokeToken = async (id: string) => {
        setRevokingId(id);
        setError(null);

        const { error: deleteError } = await supabase
            .from("mcp_tokens")
            .delete()
            .eq("id", id);

        setRevokingId(null);

        if (deleteError) {
            setError(deleteError.message);
            return;
        }

        setTokens((prev) => prev.filter((item) => item.id !== id));
        toast.add({
            type: "success",
            title: "Token Revoked",
            description: "The AI assistant can no longer use this key.",
        });
    };

    const handleCopy = async (text: string, type: "url" | "token") => {
        await navigator.clipboard.writeText(text);
        setCopiedType(type);
        toast.add({
            type: "info",
            title: type === "url" ? "Server URL Copied" : "Token Copied",
            description: "Copied to clipboard.",
        });
        setTimeout(() => setCopiedType(null), 2000);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="w-full max-w-[calc(100%-2rem)] sm:max-w-[480px] overflow-hidden bg-card border-border">
                <DialogHeader className="min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                            <Terminal className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <DialogTitle className="text-xl font-bold truncate">
                                MCP Integration
                            </DialogTitle>
                            <DialogDescription className="text-muted-foreground text-sm">
                                Connect your AI assistant securely to your tasks and notes.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="min-w-0 space-y-4 pt-2">
                    {error && <p className="text-rose-500 text-xs break-words">{error}</p>}

                    {/* MCP Endpoint */}
                    <div className="min-w-0 space-y-1.5">
                        <span className="text-xs font-medium text-muted-foreground">
                            MCP Server Endpoint
                        </span>
                        <div className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
                            <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                                {mcpEndpoint}
                            </code>
                            <button
                                type="button"
                                onClick={() => handleCopy(mcpEndpoint, "url")}
                                className="inline-flex shrink-0 items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                                title="Copy MCP URL"
                            >
                                {copiedType === "url" ? (
                                    <Check className="size-4 text-emerald-400" />
                                ) : (
                                    <Copy className="size-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Newly created token alert */}
                    {newlyCreatedToken && (
                        <div className="min-w-0 space-y-2 rounded-md border border-emerald-500/50 bg-emerald-500/10 p-3">
                            <p className="text-xs font-medium text-emerald-400">
                                Save this token now — it won&apos;t be displayed again:
                            </p>
                            <div className="flex min-w-0 items-center gap-2 rounded-md border border-emerald-500/30 bg-background px-2.5 py-1.5">
                                <code className="min-w-0 flex-1 truncate font-mono text-xs text-emerald-300">
                                    {newlyCreatedToken}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(newlyCreatedToken, "token")}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/30 transition-colors cursor-pointer"
                                >
                                    {copiedType === "token" ? (
                                        <>
                                            <Check className="size-3.5" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="size-3.5" />
                                            Copy
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Create token form */}
                    <form onSubmit={handleCreateToken} className="flex min-w-0 gap-2">
                        <input
                            type="text"
                            placeholder="Token name (e.g. Gemini, Cursor)"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            disabled={isCreating}
                            className="min-w-0 flex-1 rounded-md border border-emerald-500/50 bg-background px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                        />
                        <button
                            type="submit"
                            disabled={isCreating}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2 text-sm rounded-md bg-emerald-500 text-black hover:bg-emerald-600 transition-colors cursor-pointer disabled:opacity-50 font-semibold"
                        >
                            {isCreating ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <Plus className="size-4" />
                                    Generate
                                </>
                            )}
                        </button>
                    </form>

                    {/* Active tokens list */}
                    <div className="min-w-0 space-y-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Active Tokens ({tokens.length})
                        </span>

                        <div className="max-h-48 space-y-2 overflow-y-auto pr-0.5">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-6 text-muted-foreground text-xs gap-2">
                                    <Loader2 className="size-4 animate-spin" />
                                    Loading tokens...
                                </div>
                            ) : tokens.length === 0 ? (
                                <p className="rounded-md border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                                    No tokens generated yet. Create one to connect your AI client.
                                </p>
                            ) : (
                                tokens.map((token) => (
                                    <div
                                        key={token.id}
                                        className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-background/70 px-3 py-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {token.name}
                                            </p>
                                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                                                {token.token_prefix}
                                                {token.last_used_at
                                                    ? ` • Last used ${new Date(
                                                        token.last_used_at
                                                    ).toLocaleDateString()}`
                                                    : " • Unused"}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={revokingId === token.id}
                                            onClick={() => handleRevokeToken(token.id)}
                                            title="Revoke token"
                                            className="inline-flex shrink-0 items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            {revokingId === token.id ? (
                                                <Loader2 className="size-4 animate-spin" />
                                            ) : (
                                                <Trash2 className="size-4" />
                                            )}
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Footer actions */}
                    <div className="flex justify-end gap-3 pt-2">
                        <DialogClose className="px-4 py-2 text-sm font-medium rounded-md border border-border bg-transparent hover:bg-muted transition-colors cursor-pointer">
                            Close
                        </DialogClose>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default McpTokensDialog;