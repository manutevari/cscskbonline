import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE = "cscskb_appointment_admin";
const SESSION_SECONDS = 8 * 60 * 60;

function secret() { return process.env.CSCSKB_APPOINTMENT_ADMIN_SESSION_SECRET || ""; }
function signature(expiry: string, role: "setup" | "admin") {
  return createHmac("sha256", secret()).update(`${expiry}.${role}`).digest("hex");
}
function validSession(request: NextRequest, role: "setup" | "admin") {
  const value = request.cookies.get(COOKIE)?.value || "";
  const [expiry, supplied, actualRole] = value.split(".");
  if (!expiry || !supplied || actualRole !== role || !/^\d+$/.test(expiry) || Number(expiry) <= Math.floor(Date.now() / 1000) || !secret()) return false;
  const expected = signature(expiry, role);
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function setSession(response: NextResponse, role: "setup" | "admin") {
  const expiry = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  response.cookies.set(COOKIE, `${expiry}.${signature(expiry, role)}.${role}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    path: "/", maxAge: SESSION_SECONDS,
  });
  return response;
}
export function hasAppointmentAdminSession(request: NextRequest) { return validSession(request, "admin"); }
export function hasAppointmentAdminSetupSession(request: NextRequest) { return validSession(request, "setup"); }
export function setAppointmentAdminSession(response: NextResponse) { return setSession(response, "admin"); }
export function setAppointmentAdminSetupSession(response: NextResponse) { return setSession(response, "setup"); }
export function clearAppointmentAdminSession(response: NextResponse) {
  response.cookies.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
export function adminUnauthorized() {
  return NextResponse.json({ error: "Admin login required." }, { status: 401, headers: { "Cache-Control": "no-store" } });
}
