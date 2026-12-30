import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function getSupabaseAdmin() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { persistSession: false } }
    );
}

export async function POST(req: Request) {
    try {
        const authHeader = req.headers.get("Authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const accessToken = authHeader.slice("Bearer ".length).trim();
        const supabaseAdmin = getSupabaseAdmin();

        const {
            data: { user },
            error: userError,
        } = await supabaseAdmin.auth.getUser(accessToken);

        if (userError || !user) {
            return NextResponse.json({ error: "Invalid session" }, { status: 401 });
        }

        const body = await req.json();
        const {
            client_id,
            redirect_uri,
            state,
            code_challenge,
            code_challenge_method,
        } = body;

        if (!client_id) {
            return NextResponse.json({ error: "Missing client_id" }, { status: 400 });
        }

        const { data: connector, error: connectorError } = await supabaseAdmin
            .from("mcp_connectors")
            .select("id, user_id, name")
            .eq("client_id", client_id)
            .eq("user_id", user.id)
            .single();

        if (connectorError || !connector) {
            return NextResponse.json({ error: "Invalid client_id" }, { status: 400 });
        }

        if (!redirect_uri) {
            return NextResponse.json(
                { error: "Missing redirect_uri" },
                { status: 400 }
            );
        }

        const code = `dw_code_${crypto.randomBytes(24).toString("hex")}`;
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

        const { error: insertError } = await supabaseAdmin
            .from("oauth_codes")
            .insert({
                code,
                user_id: user.id,
                client_id,
                redirect_uri,
                code_challenge: code_challenge || null,
                code_challenge_method: code_challenge_method || null,
                expires_at: expiresAt,
            });

        if (insertError) {
            throw insertError;
        }

        const callbackUrl = new URL(redirect_uri);
        callbackUrl.searchParams.set("code", code);
        if (state) callbackUrl.searchParams.set("state", state);

        return NextResponse.json({ redirect_to: callbackUrl.toString() });
    } catch (err: any) {
        return NextResponse.json(
            { error: err.message || "Authorization failed" },
            { status: 500 }
        );
    }
}