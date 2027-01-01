import { randomBytes, scryptSync } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasAppointmentAdminSetupSession, setAppointmentAdminSession, adminUnauthorized } from "@/lib/appointment-admin-auth";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (!hasAppointmentAdminSetupSession(request)) return adminUnauthorized();
  try {
    const { newPassword } = await request.json();
    const password = String(newPassword || "");
    if (password.length < 12 || password.length > 128) return NextResponse.json({ error: "New password must be 12–128 characters." }, { status: 400 });
    const salt = randomBytes(16).toString("hex");
    const passwordHash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });
    const response = await fetch(`${url}/rest/v1/appointment_admin_credentials?id=eq.1`, {
      method: "PATCH", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ password_hash: passwordHash, must_change_password: false, updated_at: new Date().toISOString() }), cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: "Could not save the new password." }, { status: 503 });
    return setAppointmentAdminSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
  } catch { return NextResponse.json({ error: "Unable to set the new password." }, { status: 400 }); }
}
