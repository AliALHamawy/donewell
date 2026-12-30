import crypto from "crypto";

export function sha256Hex(value: string): string {
    return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateConnectorCredentials() {
    const clientId = `dw_cid_${crypto.randomBytes(12).toString("hex")}`;
    const clientSecret = `dw_cs_${crypto.randomBytes(24).toString("hex")}`;
    const clientSecretHash = sha256Hex(clientSecret);
    return { clientId, clientSecret, clientSecretHash };
}

export function verifySecret(plainSecret: string, storedHash: string): boolean {
    const incomingHash = sha256Hex(plainSecret);
    const a = Buffer.from(incomingHash, "hex");
    const b = Buffer.from(storedHash, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}