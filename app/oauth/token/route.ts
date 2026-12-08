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

function sha256Hex(value: string): string {
    return crypto.createHash("sha256").update(value).digest("hex");
}

function base64UrlSha256(verifier: string): string {
    return crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

export async function POST(req: Request) {
    try {
        const contentType = req.headers.get("content-type") || "";
        let params: Record<string, string> = {};

        if (contentType.includes("application/x-www-form-urlencoded")) {
            const formData = await req.formData();
            formData.forEach((value, key) => {
                params[key] = String(value);
            });
        } else {
            params = await req.json();
        }

        // استخراج client_id و client_secret من Body أو من Basic Auth Header
        let clientId = params.client_id;
        let clientSecret = params.client_secret;

        const authHeader = req.headers.get("Authorization");
        if (authHeader?.startsWith("Basic ")) {
            const decoded = Buffer.from(
                authHeader.slice("Basic ".length),
                "base64"
            ).toString("utf-8");
            const [basicId, basicSecret] = decoded.split(":");
            clientId = clientId || basicId;
            clientSecret = clientSecret || basicSecret;
        }

        if (
            clientId !== process.env.MCP_OAUTH_CLIENT_ID ||
            clientSecret !== process.env.MCP_OAUTH_CLIENT_SECRET
        ) {
            return NextResponse.json(
                { error: "invalid_client", error_description: "Invalid client credentials" },
                { status: 401 }
            );
        }

        if (params.grant_type !== "authorization_code") {
            return NextResponse.json(
                { error: "unsupported_grant_type" },
                { status: 400 }
            );
        }

        const code = params.code;
        const redirectUri = params.redirect_uri;
        const codeVerifier = params.code_verifier;

        if (!code) {
            return NextResponse.json({ error: "invalid_request" }, { status: 400 });
        }

        const supabaseAdmin = getSupabaseAdmin();

        const { data: authCode, error: codeError } = await supabaseAdmin
            .from("oauth_codes")
            .select("*")
            .eq("code", code)
            .single();

        if (codeError || !authCode) {
            return NextResponse.json(
                { error: "invalid_grant", error_description: "Code not found or already used" },
                { status: 400 }
            );
        }

        // حذف الكود فوراً لمنع إعادة استخدامه
        await supabaseAdmin.from("oauth_codes").delete().eq("code", code);

        if (new Date(authCode.expires_at) < new Date()) {
            return NextResponse.json(
                { error: "invalid_grant", error_description: "Authorization code expired" },
                { status: 400 }
            );
        }

        if (redirectUri && authCode.redirect_uri !== redirectUri) {
            return NextResponse.json(
                { error: "invalid_grant", error_description: "Redirect URI mismatch" },
                { status: 400 }
            );
        }

        // التحقق من PKCE إذا تم إرساله
        if (authCode.code_challenge) {
            if (!codeVerifier) {
                return NextResponse.json(
                    { error: "invalid_grant", error_description: "Missing code_verifier" },
                    { status: 400 }
                );
            }
            const computed =
                authCode.code_challenge_method === "S256"
                    ? base64UrlSha256(codeVerifier)
                    : codeVerifier;

            if (computed !== authCode.code_challenge) {
                return NextResponse.json(
                    { error: "invalid_grant", error_description: "Invalid code_verifier" },
                    { status: 400 }
                );
            }
        }

        // توليد توكن MCP خاص بالمستخدم وحفظه في mcp_tokens
        const plainToken = `dw_mcp_${crypto.randomBytes(24).toString("hex")}`;
        const tokenHash = sha256Hex(plainToken);
        const tokenPrefix = `${plainToken.slice(0, 14)}...`;

        const { error: tokenInsertError } = await supabaseAdmin
            .from("mcp_tokens")
            .insert({
                user_id: authCode.user_id,
                name: "Gemini OAuth",
                token_hash: tokenHash,
                token_prefix: tokenPrefix,
            });

        if (tokenInsertError) {
            throw tokenInsertError;
        }

        return NextResponse.json({
            access_token: plainToken,
            token_type: "Bearer",
            scope: "mcp:tools",
        });
    } catch (err: any) {
        return NextResponse.json(
            { error: "server_error", error_description: err.message },
            { status: 500 }
        );
    }
}