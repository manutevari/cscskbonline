import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { clearAppointmentAdminSession, setAppointmentAdminSession } from "@/lib/appointment-admin-auth";

export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  try {
    const configured = process.env.CSCSKB_APPOINTMENT_ADMIN_PASSWORD || "";
    const sessionSecret = process.env.CSCSKB_APPOINTMENT_ADMIN_SESSION_SECRET || "";
    if (!configured || !sessionSecret) return NextResponse.json({ error: "Admin login is not configured yet. Add the two appointment-admin secrets in Vercel." }, { status: 503 });
    const body = await request.json();
    const supplied = String(body.password || "");
    const a = Buffer.from(supplied), b = Buffer.from(configured);
    if (!a.length || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
    return setAppointmentAdminSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
  } catch {
    return NextResponse.json({ error: "Unable to log in." }, { status: 400 });
  }
}
export async function DELETE() {
  return clearAppointmentAdminSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));
}
