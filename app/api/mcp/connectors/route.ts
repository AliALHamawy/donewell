import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { generateConnectorCredentials } from "@/lib/mcp-auth";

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

async function getAuthenticatedUserId(req: Request): Promise<string | null> {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;

    const accessToken = authHeader.slice("Bearer ".length).trim();
    if (!accessToken) return null;

    const supabaseAdmin = getSupabaseAdmin();
    const {
        data: { user },
        error,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) return null;
    return user.id;
}

export async function GET(req: Request) {
    try {
        const userId = await getAuthenticatedUserId(req);
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const supabaseAdmin = getSupabaseAdmin();
        const { data, error } = await supabaseAdmin
            .from("mcp_connectors")
            .select("id, name, client_id, last_used_at, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return NextResponse.json({ connectors: data ?? [] });
    } catch (err: any) {
        return NextResponse.json(
            { error: err.message || "Failed to load connectors" },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    try {
        const userId = await getAuthenticatedUserId(req);
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const name = String(body?.name ?? "").trim() || "AI Connector";

        const { clientId, clientSecret, clientSecretHash } =
            generateConnectorCredentials();

        const supabaseAdmin = getSupabaseAdmin();
        const { data, error } = await supabaseAdmin
            .from("mcp_connectors")
            .insert({
                user_id: userId,
                name,
                client_id: clientId,
                client_secret_hash: clientSecretHash,
            })
            .select("id, name, client_id, last_used_at, created_at")
            .single();

        if (error) throw error;

        return NextResponse.json(
            {
                connector: data,
                client_id: clientId,
                client_secret: clientSecret,
            },
            { status: 201 }
        );
    } catch (err: any) {
        return NextResponse.json(
            { error: err.message || "Failed to create connector" },
            { status: 500 }
        );
    }
}

export async function DELETE(req: Request) {
    try {
        const userId = await getAuthenticatedUserId(req);
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "Missing connector id" }, { status: 400 });
        }

        const supabaseAdmin = getSupabaseAdmin();
        const { error } = await supabaseAdmin
            .from("mcp_connectors")
            .delete()
            .eq("id", id)
            .eq("user_id", userId);

        if (error) throw error;

        return NextResponse.json({ ok: true });
    } catch (err: any) {
        return NextResponse.json(
            { error: err.message || "Failed to delete connector" },
            { status: 500 }
        );
    }
}