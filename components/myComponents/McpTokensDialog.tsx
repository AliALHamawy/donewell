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
import { Check, Copy, Loader2, Plus, Terminal, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "@/components/ui/toast";

interface ConnectorItem {
    id: string;
    name: string;
    client_id: string;
    last_used_at: string | null;
    created_at: string;
}

interface CreatedConnectorCredentials {
    client_id: string;
    client_secret: string;
}

interface McpTokensDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const McpTokensDialog = ({ open, onOpenChange }: McpTokensDialogProps) => {
    const [connectors, setConnectors] = useState<ConnectorItem[]>([]);
    const [label, setLabel] = useState<string>("");
    const [createdCreds, setCreatedCreds] =
        useState<CreatedConnectorCredentials | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isCreating, setIsCreating] = useState<boolean>(false);
    const [revokingId, setRevokingId] = useState<string | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mcpEndpoint =
        typeof window !== "undefined"
            ? `${window.location.origin}/api/mcp`
            : "https://donewell-task.vercel.app/api/mcp";

    const getAccessToken = async (): Promise<string | null> => {
        const {
            data: { session },
        } = await supabase.auth.getSession();
        return session?.access_token ?? null;
    };

    const fetchConnectors = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const token = await getAccessToken();
            if (!token) {
                setError("You must be signed in to manage MCP connectors.");
                return;
            }

            const res = await fetch("/api/mcp/connectors", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to load connectors.");
            }

            setConnectors(data.connectors ?? []);
        } catch (err: any) {
            setError(err.message || "Failed to load connectors.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (open) {
            setCreatedCreds(null);
            setLabel("");
            setError(null);
            fetchConnectors();
        }
    }, [open]);

    const handleCreateConnector = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);
        setError(null);

        try {
            const token = await getAccessToken();
            if (!token) {
                setError("You must be signed in to generate credentials.");
                return;
            }

            const res = await fetch("/api/mcp/connectors", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name: label.trim() || "AI Connector" }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Failed to create connector.");
            }

            setCreatedCreds({
                client_id: data.client_id,
                client_secret: data.client_secret,
            });
            setLabel("");
            await fetchConnectors();

            toast.add({
                type: "success",
                title: "Connector Created",
                description: "Save Client ID and Client Secret now.",
            });
        } catch (err: any) {
            setError(err.message || "Failed to create connector.");
        } finally {
            setIsCreating(false);
        }
    };

    const handleDeleteConnector = async (id: string) => {
        setRevokingId(id);
        setError(null);

        try {
            const token = await getAccessToken();
            if (!token) {
                setError("Unauthorized.");
                return;
            }

            const res = await fetch(`/api/mcp/connectors?id=${encodeURIComponent(id)}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Failed to delete connector.");
            }

            setConnectors((prev) => prev.filter((item) => item.id !== id));
            toast.add({
                type: "success",
                title: "Connector Removed",
                description: "Access for this connector has been revoked.",
            });
        } catch (err: any) {
            setError(err.message || "Failed to delete connector.");
        } finally {
            setRevokingId(null);
        }
    };

    const handleCopy = async (text: string, key: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        toast.add({
            type: "info",
            title: "Copied",
            description: "Copied to clipboard.",
        });
        setTimeout(() => setCopiedKey(null), 2000);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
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
                                Generate Client ID &amp; Secret per AI connector.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="min-w-0 space-y-4 pt-2">
                    {error && (
                        <p className="text-rose-500 text-xs break-words">{error}</p>
                    )}

                    {/* Endpoint */}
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
                                {copiedKey === "url" ? (
                                    <Check className="size-4 text-emerald-400" />
                                ) : (
                                    <Copy className="size-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* One-time Client ID & Client Secret */}
                    {createdCreds && (
                        <div className="min-w-0 space-y-2 rounded-md border border-emerald-500/50 bg-emerald-500/10 p-3">
                            <p className="text-xs font-medium text-emerald-400">
                                Save these now — Client Secret won&apos;t be shown again:
                            </p>

                            <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-background px-2.5 py-1.5">
                                <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                                    Client ID: {createdCreds.client_id}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(createdCreds.client_id, "cid")}
                                    className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs cursor-pointer"
                                >
                                    {copiedKey === "cid" ? "Copied" : "Copy"}
                                </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-background px-2.5 py-1.5">
                                <code className="min-w-0 flex-1 truncate font-mono text-xs text-emerald-300">
                                    Client Secret: {createdCreds.client_secret}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(createdCreds.client_secret, "cs")}
                                    className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-1 text-xs text-emerald-300 cursor-pointer"
                                >
                                    {copiedKey === "cs" ? "Copied" : "Copy"}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Create connector form */}
                    <form onSubmit={handleCreateConnector} className="flex min-w-0 gap-2">
                        <input
                            type="text"
                            placeholder="Connector name (e.g. Gemini, Claude)"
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

                    {/* Active connectors list */}
                    <div className="min-w-0 space-y-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Active Connectors ({connectors.length})
                        </span>

                        <div className="max-h-48 space-y-2 overflow-y-auto pr-0.5">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-6 text-muted-foreground text-xs gap-2">
                                    <Loader2 className="size-4 animate-spin" />
                                    Loading connectors...
                                </div>
                            ) : connectors.length === 0 ? (
                                <p className="rounded-md border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                                    No connectors yet. Generate one to connect your AI client.
                                </p>
                            ) : (
                                connectors.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-background/70 px-3 py-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {item.name}
                                            </p>
                                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                                                {item.client_id}
                                                {item.last_used_at
                                                    ? ` • Last used ${new Date(
                                                        item.last_used_at
                                                    ).toLocaleDateString()}`
                                                    : " • Unused"}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(item.client_id, item.id)}
                                                title="Copy Client ID"
                                                className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                            >
                                                {copiedKey === item.id ? (
                                                    <Check className="size-4 text-emerald-400" />
                                                ) : (
                                                    <Copy className="size-4" />
                                                )}
                                            </button>

                                            <button
                                                type="button"
                                                disabled={revokingId === item.id}
                                                onClick={() => handleDeleteConnector(item.id)}
                                                title="Delete connector"
                                                className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {revokingId === item.id ? (
                                                    <Loader2 className="size-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="size-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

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