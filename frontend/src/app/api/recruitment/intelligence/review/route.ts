import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIELDS = ["start", "last", "correction", "examDate", "admit", "result"] as const;
const DOMAINS = [
  "ssc.gov.in", "uppsc.up.nic.in", "uppsc.up.gov.in", "upsssc.gov.in", "uppbpb.gov.in",
  "rrbapply.gov.in", "rrbcdg.gov.in", "upessc.up.gov.in", "apply.upessc.org", "nta.ac.in",
  "ctet.nic.in", "cbse.gov.in", "nielit.gov.in", "upsc.gov.in", "ibps.in", "sbi.co.in",
  "rbi.org.in", "joinindianarmy.nic.in", "joinindiannavy.gov.in", "agnipathvayu.cdac.in",
  "upmsp.edu.in", "navodaya.gov.in", "licindia.in", "updeled.gov.in", "allahabadhighcourt.in"
];
function official(url: unknown): url is string {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url), host = parsed.hostname.toLowerCase();
    return parsed.protocol === "https:" && DOMAINS.some(d => host === d || host.endsWith("." + d));
  } catch { return false; }
}
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export async function POST(request: NextRequest) {
  const actor = authenticateMarketingActor(request);
  if (!actor || actor.role !== "owner_admin") return unauthorized();
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });
  try {
    const body = await request.json();
    const documentId = typeof body?.documentId === "string" ? body.documentId : "";
    const evidenceUrl = body?.evidenceUrl;
    const submitted = body?.fields;
    if (!documentId || !official(evidenceUrl) || !submitted || typeof submitted !== "object" || Array.isArray(submitted)) {
      return NextResponse.json({ error: "documentId, official evidenceUrl and fields are required." }, { status: 400 });
    }
    const fields: Record<string, string> = {};
    for (const [name, value] of Object.entries(submitted)) {
      if (!FIELDS.includes(name as any) || !validDate(value)) {
        return NextResponse.json({ error: `Invalid or unsupported date field: ${name}` }, { status: 400 });
      }
      fields[name] = value;
    }
    if (!Object.keys(fields).length) return NextResponse.json({ error: "At least one verified date field is required." }, { status: 400 });
    const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
    const root = base.replace(/\/$/, "") + "/rest/v1";
    const lookup = await fetch(`${root}/recruitment_documents?id=eq.${encodeURIComponent(documentId)}&select=id,source_url,source_domain,organization,candidate_dates`, { headers, cache: "no-store" });
    if (!lookup.ok) throw new Error("Could not load the discovery record.");
    const found = await lookup.json();
    const record = Array.isArray(found) ? found[0] : null;
    if (!record || !official(record.source_url)) return NextResponse.json({ error: "Discovery record not found or source is not on the official-domain allowlist." }, { status: 404 });
    if (evidenceUrl !== record.source_url) return NextResponse.json({ error: "Evidence URL must exactly match the discovery record source URL." }, { status: 400 });
    const candidateDates = { ...(record.candidate_dates || {}), ...fields };
    const evidenceUpdate = await fetch(`${root}/recruitment_evidence?document_id=eq.${encodeURIComponent(documentId)}&source_url=eq.${encodeURIComponent(record.source_url)}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ evidence_status: "officially_confirmed", metadata: { reviewedBy: actor.id, reviewEvidenceUrl: evidenceUrl, reviewedAt: new Date().toISOString() } }),
      cache: "no-store"
    });
    if (!evidenceUpdate.ok) throw new Error("Could not update the matching official evidence record.");
    const evidenceRows = await evidenceUpdate.json();
    if (!Array.isArray(evidenceRows) || evidenceRows.length === 0) throw new Error("No matching evidence record exists; the discovery record remains pending review.");
    const update = await fetch(`${root}/recruitment_documents?id=eq.${encodeURIComponent(documentId)}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ candidate_dates: candidateDates, verification_status: "verified", verified_at: new Date().toISOString(), verified_by: actor.id, updated_at: new Date().toISOString() }),
      cache: "no-store"
    });
    if (!update.ok) {
      await fetch(`${root}/recruitment_evidence?document_id=eq.${encodeURIComponent(documentId)}&source_url=eq.${encodeURIComponent(record.source_url)}`, {
        method: "PATCH", headers,
        body: JSON.stringify({ evidence_status: "pending_review", metadata: { reviewRollbackAt: new Date().toISOString(), reviewRollbackReason: "document_update_failed" } }),
        cache: "no-store"
      });
      throw new Error("Could not update the verified recruitment record; evidence was returned to pending review.");
    }
    return NextResponse.json({
      verified: true, exam: record.organization, fields, evidenceUrl,
      message: "Verified dates are now eligible for the public Exam Register feed."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Verification failed." }, { status: 503 });
  }
}
