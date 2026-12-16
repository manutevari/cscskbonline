import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { clearAppointmentAdminSession, setAppointmentAdminSession, setAppointmentAdminSetupSession } from "@/lib/appointment-admin-auth";

export const dynamic = "force-dynamic";
const TABLE = "appointment_admin_credentials";
function config(requireSetupKey = false) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !process.env.CSCSKB_APPOINTMENT_ADMIN_SESSION_SECRET || (requireSetupKey && !process.env.CSCSKB_APPOINTMENT_ADMIN_SETUP_KEY)) {
    throw new Error("Admin setup is not configured. Add the Supabase server credentials, session secret and setup key in Vercel.");
  }
  return { url, key };
}
async function db(path: string, init: RequestInit = {}) {
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: {
    apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json",
    Prefer: "return=representation", ...(init.headers || {}),
  }, cache: "no-store" });
  const body = await response.text();
  if (!response.ok) throw new Error(body || "Admin credential storage failed.");
  return body ? JSON.parse(body) : [];
}
function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}
function verifyPassword(password: string, stored: string) {
  const [kind, salt, digest] = stored.split("$");
  if (kind !== "scrypt" || !salt || !digest) return false;
  const actual = scryptSync(password, salt, 64), expected = Buffer.from(digest, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function recoveryHash(code: string) { return createHash("sha256").update(code.replace(/[^a-z0-9]/gi, "").toUpperCase()).digest("hex"); }

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    if (username !== "admin") return NextResponse.json({ error: "Username must be admin." }, { status: 401 });
    const rows = await db(`${TABLE}?id=eq.1&select=password_hash,must_change_password,recovery_code_hash&limit=1`);
    if (!rows.length) {
      const setupKey = String(body.setupKey || "");
      const expectedSetupKey = Buffer.from(process.env.CSCSKB_APPOINTMENT_ADMIN_SETUP_KEY || "");
      const suppliedSetupKey = Buffer.from(setupKey);
      const validSetupKey = expectedSetupKey.length > 0 && expectedSetupKey.length === suppliedSetupKey.length && timingSafeEqual(expectedSetupKey, suppliedSetupKey);
      if (password !== "admin" || !validSetupKey) {
        return NextResponse.json({ error: "First-time setup requires admin/admin and the private setup key." }, { status: 401 });
      }
      const recoveryCode = randomBytes(18).toString("hex").toUpperCase().match(/.{1,6}/g)!.join("-");
      await db(TABLE, { method: "POST", body: JSON.stringify({
        id: 1, password_hash: hashPassword("admin"), must_change_password: true,
        recovery_code_hash: recoveryHash(recoveryCode),
      }) });
      const response = NextResponse.json({ ok: true, requiresPasswordChange: true, recoveryCode }, { headers: { "Cache-Control": "no-store" } });
      return setAppointmentAdminSetupSession(response);
    }
    const account = rows[0];
    if (!verifyPassword(password, String(account.password_hash || ""))) {
      return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
    }
    if (account.must_change_password) {
      return setAppointmentAdminSetupSession(NextResponse.json({ ok: true, requiresPasswordChange: true }, { headers: { "Cache-Control": "no-store" } }));
    }
    return setAppointmentAdminSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to log in." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
export async function DELETE() {
  return clearAppointmentAdminSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
}
