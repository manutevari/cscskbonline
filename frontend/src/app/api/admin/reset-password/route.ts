import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { setAppointmentAdminSession } from "@/lib/appointment-admin-auth";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  try {
    const { recoveryCode, newPassword } = await request.json();
    const code = String(recoveryCode || "").replace(/[^a-z0-9]/gi, "").toUpperCase();
    const password = String(newPassword || "");
    if (!code || password.length < 12 || password.length > 128) return NextResponse.json({ error: "Enter the recovery code and a 12–128 character new password." }, { status: 400 });
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });
    const lookup = await fetch(`${url}/rest/v1/appointment_admin_credentials?id=eq.1&select=recovery_code_hash&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" });
    if (!lookup.ok) return NextResponse.json({ error: "Unable to verify recovery code." }, { status: 503 });
    const rows = await lookup.json();
    const expected = Buffer.from(String(rows[0]?.recovery_code_hash || ""), "hex");
    const actual = Buffer.from(createHash("sha256").update(code).digest("hex"), "hex");
    if (!expected.length || expected.length !== actual.length || !timingSafeEqual(expected, actual)) return NextResponse.json({ error: "Recovery code is incorrect." }, { status: 401 });
    const salt = randomBytes(16).toString("hex");
    const passwordHash = `scrypt${salt}${scryptSync(password, salt, 64).toString("hex")}`;\n    const nextRecoveryCode = randomBytes(18).toString("hex").toUpperCase().match(/.{1,6}/g)!.join("-");\n    const nextRecoveryHash = createHash("sha256").update(nextRecoveryCode.replace(/[^a-z0-9]/gi, "").toUpperCase()).digest("hex");
    const update = await fetch(`${url}/rest/v1/appointment_admin_credentials?id=eq.1`, {
      method: "PATCH", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ password_hash: passwordHash, recovery_code_hash: nextRecoveryHash, must_change_password: false, updated_at: new Date().toISOString() }), cache: "no-store",
    });
    if (!update.ok) return NextResponse.json({ error: "Could not reset the password." }, { status: 503 });
    return setAppointmentAdminSession(NextResponse.json({ ok: true, recoveryCode: nextRecoveryCode }, { headers: { "Cache-Control": "no-store" } }));
  } catch { return NextResponse.json({ error: "Unable to reset the password." }, { status: 400 }); }
}
