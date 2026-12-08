import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

export const dynamic = "force-dynamic";

function getSupabaseAdmin() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
        throw new Error(
            "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
        );
    }

    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false },
    });
}

function hashToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}

async function resolveUserIdFromAuthHeader(
    authHeader: string | null
): Promise<string | null> {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return null;
    }

    const rawToken = authHeader.slice("Bearer ".length).trim();
    if (!rawToken) return null;

    const supabaseAdmin = getSupabaseAdmin();
    const tokenHash = hashToken(rawToken);

    const { data, error } = await supabaseAdmin
        .from("mcp_tokens")
        .select("id, user_id")
        .eq("token_hash", tokenHash)
        .single();

    if (error || !data) {
        return null;
    }

    // تحديث وقت آخر استخدام بشكل غير معطّل للاستجابة
    supabaseAdmin
        .from("mcp_tokens")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", data.id)
        .then(() => { });

    return data.user_id as string;
}

function createMcpServer(userId: string) {
    const server = new Server(
        {
            name: "donewell-mcp",
            version: "1.0.0",
        },
        {
            capabilities: {
                tools: {},
            },
        }
    );

    server.setRequestHandler(ListToolsRequestSchema, async () => {
        return {
            tools: [
                // --- TASKS ---
                {
                    name: "get_tasks",
                    description:
                        "Get tasks for the authenticated user, optionally filtered by status (all, active, completed) or search text.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            status: {
                                type: "string",
                                enum: ["all", "active", "completed"],
                                default: "all",
                            },
                            search: { type: "string" },
                        },
                    },
                },
                {
                    name: "add_task",
                    description: "Create a new task for the authenticated user.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            title: { type: "string" },
                        },
                        required: ["title"],
                    },
                },
                {
                    name: "toggle_task",
                    description: "Mark a task as completed (true) or active (false).",
                    inputSchema: {
                        type: "object",
                        properties: {
                            task_id: { type: ["string", "number"] },
                            is_completed: { type: "boolean" },
                        },
                        required: ["task_id", "is_completed"],
                    },
                },
                {
                    name: "edit_task",
                    description: "Update the title of an existing task.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            task_id: { type: ["string", "number"] },
                            title: { type: "string" },
                        },
                        required: ["task_id", "title"],
                    },
                },
                {
                    name: "delete_task",
                    description: "Delete a task permanently.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            task_id: { type: ["string", "number"] },
                        },
                        required: ["task_id"],
                    },
                },

                // --- NOTES ---
                {
                    name: "get_notes",
                    description:
                        "Get notes for the authenticated user, optionally filtered by search query.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            search: { type: "string" },
                        },
                    },
                },
                {
                    name: "add_note",
                    description: "Create a new note with an optional title and content.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            title: { type: "string" },
                            content: { type: "string" },
                        },
                        required: ["content"],
                    },
                },
                {
                    name: "edit_note",
                    description: "Update an existing note's title and/or content.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            note_id: { type: "string" },
                            title: { type: "string" },
                            content: { type: "string" },
                        },
                        required: ["note_id"],
                    },
                },
                {
                    name: "delete_note",
                    description: "Delete a note permanently.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            note_id: { type: "string" },
                        },
                        required: ["note_id"],
                    },
                },
            ],
        };
    });

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: rawArgs } = request.params;
        const args = (rawArgs ?? {}) as Record<string, any>;
        const supabaseAdmin = getSupabaseAdmin();

        try {
            switch (name) {
                case "get_tasks": {
                    const status = (args.status as string) || "all";
                    const search = args.search as string | undefined;

                    let query = supabaseAdmin
                        .from("tasks")
                        .select("id, title, is_completed, created_at")
                        .eq("user_id", userId)
                        .order("created_at", { ascending: false });

                    if (status === "active") query = query.eq("is_completed", false);
                    if (status === "completed") query = query.eq("is_completed", true);
                    if (search) query = query.ilike("title", `%${search}%`);

                    const { data, error } = await query;
                    if (error) throw error;
                    return {
                        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
                    };
                }

                case "add_task": {
                    const title = String(args.title ?? "").trim();
                    if (!title) throw new Error("Task title is required.");

                    const { data, error } = await supabaseAdmin
                        .from("tasks")
                        .insert([{ title, is_completed: false, user_id: userId }])
                        .select("id, title, is_completed, created_at")
                        .single();

                    if (error) throw error;
                    return {
                        content: [
                            { type: "text", text: `Task created: ${JSON.stringify(data)}` },
                        ],
                    };
                }

                case "toggle_task": {
                    const taskId = args.task_id;
                    const isCompleted = Boolean(args.is_completed);

                    const { data, error } = await supabaseAdmin
                        .from("tasks")
                        .update({ is_completed: isCompleted })
                        .eq("id", taskId)
                        .eq("user_id", userId)
                        .select("id, title, is_completed, created_at")
                        .single();

                    if (error) throw error;
                    return {
                        content: [
                            { type: "text", text: `Task updated: ${JSON.stringify(data)}` },
                        ],
                    };
                }

                case "edit_task": {
                    const taskId = args.task_id;
                    const title = String(args.title ?? "").trim();
                    if (!title) throw new Error("New task title is required.");

                    const { data, error } = await supabaseAdmin
                        .from("tasks")
                        .update({ title })
                        .eq("id", taskId)
                        .eq("user_id", userId)
                        .select("id, title, is_completed, created_at")
                        .single();

                    if (error) throw error;
                    return {
                        content: [
                            { type: "text", text: `Task edited: ${JSON.stringify(data)}` },
                        ],
                    };
                }

                case "delete_task": {
                    const taskId = args.task_id;

                    const { error } = await supabaseAdmin
                        .from("tasks")
                        .delete()
                        .eq("id", taskId)
                        .eq("user_id", userId);

                    if (error) throw error;
                    return {
                        content: [{ type: "text", text: `Task ${taskId} deleted.` }],
                    };
                }

                case "get_notes": {
                    const search = args.search as string | undefined;

                    let query = supabaseAdmin
                        .from("notes")
                        .select("id, title, content, created_at")
                        .eq("user_id", userId)
                        .order("created_at", { ascending: false });

                    if (search) {
                        query = query.or(
                            `title.ilike.%${search}%,content.ilike.%${search}%`
                        );
                    }

                    const { data, error } = await query;
                    if (error) throw error;
                    return {
                        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
                    };
                }

                case "add_note": {
                    const title = args.title !== undefined ? String(args.title) : "";
                    const content = String(args.content ?? "").trim();
                    if (!content) throw new Error("Note content is required.");

                    const { data, error } = await supabaseAdmin
                        .from("notes")
                        .insert([{ title, content, user_id: userId }])
                        .select("id, title, content, created_at")
                        .single();

                    if (error) throw error;
                    return {
                        content: [
                            { type: "text", text: `Note created: ${JSON.stringify(data)}` },
                        ],
                    };
                }

                case "edit_note": {
                    const noteId = String(args.note_id ?? "");
                    const updateData: Record<string, string> = {};
                    if (args.title !== undefined) updateData.title = String(args.title);
                    if (args.content !== undefined)
                        updateData.content = String(args.content);

                    const { data, error } = await supabaseAdmin
                        .from("notes")
                        .update(updateData)
                        .eq("id", noteId)
                        .eq("user_id", userId)
                        .select("id, title, content, created_at")
                        .single();

                    if (error) throw error;
                    return {
                        content: [
                            { type: "text", text: `Note edited: ${JSON.stringify(data)}` },
                        ],
                    };
                }

                case "delete_note": {
                    const noteId = String(args.note_id ?? "");

                    const { error } = await supabaseAdmin
                        .from("notes")
                        .delete()
                        .eq("id", noteId)
                        .eq("user_id", userId);

                    if (error) throw error;
                    return {
                        content: [{ type: "text", text: `Note ${noteId} deleted.` }],
                    };
                }

                default:
                    throw new Error(`Unknown tool: ${name}`);
            }
        } catch (err: any) {
            return {
                content: [{ type: "text", text: `Error: ${err.message || String(err)}` }],
                isError: true,
            };
        }
    });

    return server;
}

export async function POST(req: Request) {
    const userId = await resolveUserIdFromAuthHeader(
        req.headers.get("Authorization")
    );

    if (!userId) {
        const origin = new URL(req.url).origin;
        return NextResponse.json(
            { error: "Invalid or missing MCP token" },
            {
                status: 401,
                headers: {
                    "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
                },
            }
        );
    }

    const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined, // وضع stateless مناسب لـ Next.js Route Handlers
    });

    const server = createMcpServer(userId);
    await server.connect(transport);

    try {
        return await transport.handleRequest(req);
    } finally {
        await server.close();
    }
}

export async function GET() {
    return NextResponse.json({
        status: "ok",
        server: "donewell-mcp",
        auth: "per-user Bearer token",
        tools: [
            "get_tasks",
            "add_task",
            "toggle_task",
            "edit_task",
            "delete_task",
            "get_notes",
            "add_note",
            "edit_note",
            "delete_note",
        ],
    });
}