import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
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

  supabaseAdmin
    .from("mcp_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id)
    .then(() => { });

  return data.user_id as string;
}

async function resolveDefaultFolderId(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  userId: string
): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("folders")
    .select("id")
    .eq("user_id", userId)
    .eq("is_default", true)
    .maybeSingle();

  if (error || !data) return null;
  return String(data.id);
}

const TOOLS_DEFINITION = [
  // --- FOLDERS ---
  {
    name: "get_folders",
    description:
      "Get all folders for the authenticated user, including pinned status, color, default flag, and task/note counts.",
    inputSchema: {
      type: "object",
      properties: {
        include_counts: { type: "boolean", default: true },
      },
    },
  },
  {
    name: "create_folder",
    description: "Create a new folder for the authenticated user.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        color: { type: "string" },
        is_pinned: { type: "boolean", default: false },
      },
      required: ["name"],
    },
  },
  {
    name: "update_folder",
    description: "Update a folder's name, color, or pinned status.",
    inputSchema: {
      type: "object",
      properties: {
        folder_id: { type: "string" },
        name: { type: "string" },
        color: { type: "string" },
        is_pinned: { type: "boolean" },
      },
      required: ["folder_id"],
    },
  },
  {
    name: "delete_folder",
    description: "Delete a non-default folder permanently.",
    inputSchema: {
      type: "object",
      properties: {
        folder_id: { type: "string" },
      },
      required: ["folder_id"],
    },
  },

  // --- TASKS ---
  {
    name: "get_tasks",
    description:
      "Get tasks for the authenticated user, optionally filtered by status (all, active, completed), folder_id, or search text.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["all", "active", "completed"],
          default: "all",
        },
        folder_id: { type: "string" },
        search: { type: "string" },
      },
    },
  },
  {
    name: "add_task",
    description:
      "Create a new task for the authenticated user, optionally scoped to a folder_id (falls back to default folder if omitted).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        folder_id: { type: "string" },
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
    description: "Update the title and/or folder_id of an existing task.",
    inputSchema: {
      type: "object",
      properties: {
        task_id: { type: ["string", "number"] },
        title: { type: "string" },
        folder_id: { type: ["string", "null"] },
      },
      required: ["task_id"],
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
      "Get notes for the authenticated user, optionally filtered by folder_id or search query.",
    inputSchema: {
      type: "object",
      properties: {
        folder_id: { type: "string" },
        search: { type: "string" },
      },
    },
  },
  {
    name: "add_note",
    description:
      "Create a new note with an optional title, content, and optional folder_id (falls back to default folder if omitted).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        content: { type: "string" },
        folder_id: { type: "string" },
      },
      required: ["content"],
    },
  },
  {
    name: "edit_note",
    description:
      "Update an existing note's title, content, and/or folder_id.",
    inputSchema: {
      type: "object",
      properties: {
        note_id: { type: "string" },
        title: { type: "string" },
        content: { type: "string" },
        folder_id: { type: ["string", "null"] },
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
];

async function executeTool(
  userId: string,
  name: string,
  rawArgs: unknown
): Promise<{
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}> {
  const args = (rawArgs ?? {}) as Record<string, any>;
  const supabaseAdmin = getSupabaseAdmin();

  try {
    switch (name) {
      // --- FOLDERS ---
      case "get_folders": {
        const includeCounts = args.include_counts !== false;

        const { data: folders, error } = await supabaseAdmin
          .from("folders")
          .select(
            "id, name, color, is_pinned, is_default, created_at, updated_at"
          )
          .eq("user_id", userId)
          .order("is_pinned", { ascending: false })
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (!includeCounts || !folders?.length) {
          return {
            content: [
              { type: "text", text: JSON.stringify(folders ?? [], null, 2) },
            ],
          };
        }

        const [tasksRes, notesRes] = await Promise.all([
          supabaseAdmin
            .from("tasks")
            .select("folder_id")
            .eq("user_id", userId),
          supabaseAdmin
            .from("notes")
            .select("folder_id")
            .eq("user_id", userId),
        ]);

        if (tasksRes.error) throw tasksRes.error;
        if (notesRes.error) throw notesRes.error;

        const taskCounts = new Map<string, number>();
        for (const row of tasksRes.data ?? []) {
          if (!row.folder_id) continue;
          const key = String(row.folder_id);
          taskCounts.set(key, (taskCounts.get(key) ?? 0) + 1);
        }

        const noteCounts = new Map<string, number>();
        for (const row of notesRes.data ?? []) {
          if (!row.folder_id) continue;
          const key = String(row.folder_id);
          noteCounts.set(key, (noteCounts.get(key) ?? 0) + 1);
        }

        const enriched = folders.map((f) => ({
          ...f,
          tasks_count: taskCounts.get(String(f.id)) ?? 0,
          notes_count: noteCounts.get(String(f.id)) ?? 0,
        }));

        return {
          content: [{ type: "text", text: JSON.stringify(enriched, null, 2) }],
        };
      }

      case "create_folder": {
        const folderName = String(args.name ?? "").trim();
        if (!folderName) throw new Error("Folder name is required.");

        const baseSlug = folderName
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        const slug = baseSlug || `folder-${Date.now()}`;

        const insertPayload: Record<string, any> = {
          name: folderName,
          slug,
          user_id: userId,
          is_pinned: Boolean(args.is_pinned ?? false),
          is_default: false,
        };
        if (args.color) insertPayload.color = String(args.color).trim();

        const { data, error } = await supabaseAdmin
          .from("folders")
          .insert([insertPayload])
          .select(
            "id, name, slug, color, is_pinned, is_default, created_at, updated_at"
          )
          .single();

        if (error) throw error;
        return {
          content: [
            { type: "text", text: `Folder created: ${JSON.stringify(data)}` },
          ],
        };
      }

      case "update_folder": {
        const folderId = String(args.folder_id ?? "").trim();
        if (!folderId) throw new Error("folder_id is required.");

        const updateData: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };
        if (args.name !== undefined) {
          const trimmed = String(args.name).trim();
          if (!trimmed) throw new Error("Folder name cannot be empty.");
          updateData.name = trimmed;
        }
        if (args.color !== undefined) updateData.color = String(args.color).trim();
        if (args.is_pinned !== undefined) {
          updateData.is_pinned = Boolean(args.is_pinned);
        }

        const { data, error } = await supabaseAdmin
          .from("folders")
          .update(updateData)
          .eq("id", folderId)
          .eq("user_id", userId)
          .select(
            "id, name, color, is_pinned, is_default, created_at, updated_at"
          )
          .single();

        if (error) throw error;
        return {
          content: [
            { type: "text", text: `Folder updated: ${JSON.stringify(data)}` },
          ],
        };
      }

      case "delete_folder": {
        const folderId = String(args.folder_id ?? "").trim();
        if (!folderId) throw new Error("folder_id is required.");

        const { data: existing, error: readErr } = await supabaseAdmin
          .from("folders")
          .select("id, is_default")
          .eq("id", folderId)
          .eq("user_id", userId)
          .single();

        if (readErr || !existing) throw new Error("Folder not found.");
        if (existing.is_default) {
          throw new Error("Cannot delete the default folder.");
        }

        const { error } = await supabaseAdmin
          .from("folders")
          .delete()
          .eq("id", folderId)
          .eq("user_id", userId);

        if (error) throw error;
        return {
          content: [{ type: "text", text: `Folder ${folderId} deleted.` }],
        };
      }

      // --- TASKS ---
      case "get_tasks": {
        const status = (args.status as string) || "all";
        const search = args.search as string | undefined;
        const folderId = args.folder_id as string | undefined;

        let query = supabaseAdmin
          .from("tasks")
          .select("id, title, is_completed, folder_id, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (folderId) query = query.eq("folder_id", folderId);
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

        const folderId =
          args.folder_id !== undefined && args.folder_id !== null
            ? String(args.folder_id).trim() || null
            : await resolveDefaultFolderId(supabaseAdmin, userId);

        const { data, error } = await supabaseAdmin
          .from("tasks")
          .insert([
            {
              title,
              is_completed: false,
              user_id: userId,
              folder_id: folderId,
            },
          ])
          .select("id, title, is_completed, folder_id, created_at")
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
          .select("id, title, is_completed, folder_id, created_at")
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
        const updateData: Record<string, any> = {};

        if (args.title !== undefined) {
          const title = String(args.title).trim();
          if (!title) throw new Error("New task title cannot be empty.");
          updateData.title = title;
        }
        if (args.folder_id !== undefined) {
          updateData.folder_id = args.folder_id;
        }

        if (Object.keys(updateData).length === 0) {
          throw new Error("Provide title or folder_id to update.");
        }

        const { data, error } = await supabaseAdmin
          .from("tasks")
          .update(updateData)
          .eq("id", taskId)
          .eq("user_id", userId)
          .select("id, title, is_completed, folder_id, created_at")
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

      // --- NOTES ---
      case "get_notes": {
        const search = args.search as string | undefined;
        const folderId = args.folder_id as string | undefined;

        let query = supabaseAdmin
          .from("notes")
          .select("id, title, content, folder_id, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (folderId) query = query.eq("folder_id", folderId);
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

        const folderId =
          args.folder_id !== undefined && args.folder_id !== null
            ? String(args.folder_id).trim() || null
            : await resolveDefaultFolderId(supabaseAdmin, userId);

        const { data, error } = await supabaseAdmin
          .from("notes")
          .insert([{ title, content, user_id: userId, folder_id: folderId }])
          .select("id, title, content, folder_id, created_at")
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
        const updateData: Record<string, any> = {};
        if (args.title !== undefined) updateData.title = String(args.title);
        if (args.content !== undefined) {
          updateData.content = String(args.content);
        }
        if (args.folder_id !== undefined) {
          updateData.folder_id = args.folder_id;
        }

        const { data, error } = await supabaseAdmin
          .from("notes")
          .update(updateData)
          .eq("id", noteId)
          .eq("user_id", userId)
          .select("id, title, content, folder_id, created_at")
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
}

function createMcpServer(userId: string) {
  const server = new Server(
    {
      name: "donewell-mcp",
      version: "1.1.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS_DEFINITION,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) =>
    executeTool(userId, request.params.name, request.params.arguments)
  );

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

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        error: { code: -32700, message: "Parse error: Invalid JSON" },
        id: null,
      },
      { status: 400 }
    );
  }

  if (body && typeof body.method === "string" && body.id === undefined) {
    return new NextResponse(null, { status: 202 });
  }

  const id = body?.id ?? null;
  const method = body?.method;
  const params = body?.params ?? {};

  if (method === "initialize") {
    const requestedProtocolVersion =
      typeof params.protocolVersion === "string"
        ? params.protocolVersion
        : "2024-11-05";

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: requestedProtocolVersion,
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: "donewell-mcp",
          version: "1.1.0",
        },
      },
    });
  }

  if (method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        tools: TOOLS_DEFINITION,
      },
    });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const toolArgs = params?.arguments ?? {};
    const result = await executeTool(userId, toolName, toolArgs);

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result,
    });
  }

  void createMcpServer(userId);

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    error: {
      code: -32601,
      message: `Method not found: ${String(method)}`,
    },
  });
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    server: "donewell-mcp",
    version: "1.1.0",
    auth: "per-user Bearer token",
    tools: TOOLS_DEFINITION.map((t) => t.name),
  });
}
