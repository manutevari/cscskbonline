import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const DEFAULT_ORIGINS = [
  "https://cscskb.online",
  "https://www.cscskb.online",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function allowedOrigins(): Set<string> {
  const configured = (process.env.PRIVACY_ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ORIGINS, ...configured].map((value) => {
    try { return new URL(value).origin; } catch { return ""; }
  }).filter(Boolean));
}

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, {
    status,
    headers: { "Cache-Control": "no-store", "Vary": "Origin" },
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return jsonError("Origin header is required.", 403);
  try {
    if (!allowedOrigins().has(new URL(origin).origin) || new URL(origin).origin !== origin) {
      return jsonError("Origin not allowed.", 403);
    }
  } catch {
    return jsonError("Invalid origin.", 403);
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonError("Content-Type must be application/json.", 415);
  }
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return jsonError("Request body is too large.", 413);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return jsonError("Request body is too large.", 413);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonError("Invalid request body.", 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonError("Invalid request. Please check the form and try again.", 400);
  }

  const requestType = String(body.requestType || "");
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : "";
  const mobile = typeof body.mobile === "string" ? body.mobile.replace(/\D/g, "").slice(0, 15) : "";
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) : "";
  const consent = body.consent === true;

  if (!["personal_data_deletion", "access_or_correction"].includes(requestType)) {
    return jsonError("Please choose a valid request type.", 400);
  }
  if (!consent) return jsonError("Please confirm the privacy notice before submitting.", 400);
  if (!email && !mobile) {
    return jsonError("Please provide either an email address or mobile number so the team can respond.", 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonError("Please enter a valid email address.", 400);
  }
  if (mobile && (mobile.length < 10 || mobile.length > 15)) {
    return jsonError("Please enter a valid contact number.", 400);
  }

  const config = supabaseConfig();
  if (!config) {
    return jsonError("The request service is not configured yet. Please contact the CSC centre directly.", 503);
  }

  try {
    const response = await fetch(config.url + "/rest/v1/data_deletion_requests", {
      method: "POST",
      headers: {
        apikey: config.key,
        Authorization: "Bearer " + config.key,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        request_type: requestType,
        name: name || null,
        email: email || null,
        mobile: mobile || null,
        details: details || null,
        consent_confirmed: true,
        status: "RECEIVED",
      }),
      cache: "no-store",
    });
    if (!response.ok) {
      // Never log submitted personal data or provider response bodies.
      console.error("Privacy request insert failed", response.status);
      return jsonError("Could not save the request right now. Please try again later or contact the CSC centre.", 502);
    }
    const saved: unknown = await response.json();
    const first = Array.isArray(saved) ? saved[0] as { id?: unknown } | undefined : undefined;
    return NextResponse.json({
      success: true,
      requestId: typeof first?.id === "string" ? first.id : null,
      message: "Your request has been received. The team may contact you to verify your identity before taking action.",
    }, { status: 201, headers: { "Cache-Control": "no-store", "Vary": "Origin" } });
  } catch {
    return jsonError("Could not save the request right now. Please try again later or contact the CSC centre.", 502);
  }
}
