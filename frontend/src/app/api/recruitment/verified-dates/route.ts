import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATE_FIELDS = ["start", "last", "correction", "examDate", "admit", "result"] as const;
const TEXT_FIELDS = ["notificationStatus", "citySlipStatus", "admitStatus", "resultStatus"] as const;
const URL_FIELDS = ["notificationUrl", "citySlipUrl", "admitCardUrl", "resultUrl"] as const;
const OFFICIAL_DOMAINS = [
  "ssc.gov.in", "uppsc.up.nic.in", "uppsc.up.gov.in", "upsssc.gov.in",
  "uppbpb.gov.in", "rrbapply.gov.in", "rrbcdg.gov.in", "upessc.up.gov.in",
  "apply.upessc.org", "nta.ac.in", "ctet.nic.in", "cbse.gov.in",
  "nielit.gov.in", "upsc.gov.in", "ibps.in", "sbi.co.in", "rbi.org.in",
  "joinindianarmy.nic.in", "joinindiannavy.gov.in", "agnipathvayu.cdac.in",
  "upmsp.edu.in", "navodaya.gov.in", "licindia.in", "updeled.gov.in",
  "allahabadhighcourt.in", "cpct.mp.gov.in", "rkcl.in"
];

function isOfficialUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    return parsed.protocol === "https:" && OFFICIAL_DOMAINS.some(domain => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function readDatabaseRecords() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return null;
  const url = new URL(base.replace(/\/$/, "") + "/rest/v1/recruitment_documents");
  url.searchParams.set("select", "id,organization,exam_key,cycle_key,engine_key,candidate_dates,source_url,verification_status,verified_at");
  url.searchParams.set("verification_status", "eq.verified");
  url.searchParams.set("order", "verified_at.desc");
  url.searchParams.set("limit", "500");
  const response = await fetch(url, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Verified recruitment records could not be loaded from PostgreSQL.");
  const rows = await response.json();
  const documents = Array.isArray(rows) ? rows : [];
  if (!documents.length) return [];
  const evidenceUrl = new URL(base.replace(/\\/$/, "") + "/rest/v1/recruitment_evidence");
  evidenceUrl.searchParams.set("select", "document_id,metadata,evidence_status");
  evidenceUrl.searchParams.set("document_id", "in.(" + documents.map((row: any) => row.id).filter(Boolean).join(",") + ")");
  evidenceUrl.searchParams.set("evidence_status", "eq.officially_confirmed");
  const evidenceResponse = await fetch(evidenceUrl, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  if (!evidenceResponse.ok) throw new Error("Approved recruitment field evidence could not be loaded.");
  const evidenceRows = await evidenceResponse.json();
  const approvedByDocument = new Map<string, Set<string>>();
  for (const evidence of Array.isArray(evidenceRows) ? evidenceRows : []) {
    const approvedFields = evidence.metadata?.approvedFields;
    if (typeof evidence.document_id !== "string" || !Array.isArray(approvedFields)) continue;
    const fields = approvedByDocument.get(evidence.document_id) || new Set<string>();
    for (const field of approvedFields) if (typeof field === "string") fields.add(field);
    approvedByDocument.set(evidence.document_id, fields);
  }
  return documents.flatMap((row: any) => {
    if (typeof row.organization !== "string" || !isOfficialUrl(row.source_url)) return [];
    const approvedFields = approvedByDocument.get(row.id) || new Set<string>();
    const fields: Record<string, string> = {};
    for (const field of DATE_FIELDS) {
      const date = row.candidate_dates?.[field];
      if (approvedFields.has(field) && validDate(date)) fields[field] = date;
    }
    // Text and document links stay hidden until the review workflow supports explicit approval for them.
    return Object.keys(fields).length ? [{ exam: row.organization, examKey: row.exam_key || row.engine_key || null, cycleKey: row.cycle_key || null, fields, sourceUrl: row.source_url, sourceVerifiedAt: row.verified_at || null }] : [];
  });
}

export async function GET() {
  try {
    const databaseRecords = await readDatabaseRecords();
    if (databaseRecords !== null) {
      return NextResponse.json(
        { updatedAt: new Date().toISOString(), records: databaseRecords, status: "postgres_verified_feed" },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    // Backward-compatible, manually curated fallback. It is not an automatic notification feed.
    const raw = process.env.VERIFIED_RECRUITMENT_DATES_JSON;
    if (!raw) return NextResponse.json(
      { updatedAt: new Date().toISOString(), records: [], status: "database_not_configured" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Feed must be a JSON array.");
    const records = parsed.flatMap((candidate: any) => {
      if (!candidate || typeof candidate.exam !== "string" || !candidate.exam.trim()) return [];
      const fields: Record<string, string> = {};
      for (const field of DATE_FIELDS) {
        const date = candidate.fields?.[field];
        const evidence = candidate.evidence?.[field];
        if (validDate(date) && evidence?.verified === true && isOfficialUrl(evidence?.url)) fields[field] = date;
      }
      for (const field of TEXT_FIELDS) {
        const value = candidate.fields?.[field];
        const evidence = candidate.evidence?.[field];
        if (typeof value === "string" && value.trim().length > 0 && value.length <= 100 && evidence?.verified === true && isOfficialUrl(evidence?.url)) fields[field] = value.trim();
      }
      for (const field of URL_FIELDS) {
        const value = candidate.fields?.[field];
        const evidence = candidate.evidence?.[field];
        if (isOfficialUrl(value) && evidence?.verified === true && isOfficialUrl(evidence?.url)) fields[field] = value;
      }
      return Object.keys(fields).length ? [{ exam: candidate.exam.trim(), fields }] : [];
    });
    return NextResponse.json(
      { updatedAt: new Date().toISOString(), records, status: "manual_verified_fallback" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Verified recruitment date feed is unavailable.", records: [] },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
