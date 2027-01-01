import { NextRequest, NextResponse } from "next/server";
import { adminUnauthorized, hasAppointmentAdminSession } from "@/lib/appointment-admin-auth";

export const dynamic = "force-dynamic";
const STATUSES = ["BOOKED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

async function supabase(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server credentials are not configured.");
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation", ...(init.headers || {}) },
    cache: "no-store",
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body || "Supabase request failed.");
  return body ? JSON.parse(body) : [];
}
export async function GET(request: NextRequest) {
  if (!hasAppointmentAdminSession(request)) return adminUnauthorized();
  try {
    const params = new URLSearchParams({
      select: "id,name,mobile,service,date,time,remarks,status,created_at",
      order: "date.desc,time.asc",
      limit: "500",
    });
    const date = request.nextUrl.searchParams.get("date");
    const status = request.nextUrl.searchParams.get("status");
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) params.set("date", `eq.${date}`);
    if (status && (STATUSES as readonly string[]).includes(status)) params.set("status", `eq.${status}`);
    const appointments = await supabase(`appointments?${params.toString()}`);
    return NextResponse.json({ appointments }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load appointments." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
export async function PATCH(request: NextRequest) {
  if (!hasAppointmentAdminSession(request)) return adminUnauthorized();
  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const status = String(body.status || "").toUpperCase();
    if (!id || id.length > 100 || !(STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ error: "Valid booking ID and status are required." }, { status: 400 });
    }
    const params = new URLSearchParams({ id: `eq.${id}`, select: "id,name,service,date,time,status" });
    const rows = await supabase(`appointments?${params.toString()}`, { method: "PATCH", body: JSON.stringify({ status }) });
    if (!rows.length) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    return NextResponse.json({ appointment: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update appointment." }, { status: 500 });
  }
}
