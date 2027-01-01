import { NextRequest, NextResponse } from "next/server";
import { adminUnauthorized, hasAppointmentAdminSession } from "@/lib/appointment-admin-auth";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  if (!hasAppointmentAdminSession(request)) return adminUnauthorized();
  try {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Supabase server credentials are not configured.");
    const query = new URLSearchParams({ select: "id,name,mobile,service,date,time,status,created_at", order: "date.desc,time.asc", limit: "5000" });
    const response = await fetch(`${url}/rest/v1/appointments?${query.toString()}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" });
    if (!response.ok) throw new Error("Unable to export bookings.");
    const rows = await response.json();
    const columns = ["id","name","mobile","service","date","time","status","created_at"];
    const quote = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [columns.join(","), ...rows.map((r: Record<string, unknown>) => columns.map(c => quote(r[c])).join(","))].join("\r\n");
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="csc-appointments.csv"', "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Export failed." }, { status: 500 });
  }
}
