import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATE_FIELDS = ["start", "last", "correction", "examDate", "admit", "result"] as const;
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
  url.searchParams.set("select", "organization,candidate_dates,source_url,verification_status");
  url.searchParams.set("verification_status", "in.(verified,pending_review)");
  url.searchParams.set("order", "verified_at.desc,organization.asc");
  const batchSize = 500;
  const rows: any[] = [];
  // Fetch in ranges so the API is not limited to one 500-record response.
  // Continue until PostgreSQL returns a short batch (or an empty batch).
  for (let offset = 0; ; offset += batchSize) {
    const response = await fetch(url, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: `${offset}-${offset + batchSize - 1}`,
        "Range-Unit": "items"
      },
      cache: "no-store", signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("Verified recruitment records could not be loaded from PostgreSQL.");
    const batch = await response.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    rows.push(...batch);
    if (batch.length < batchSize) break;
  }
  return (Array.isArray(rows) ? rows : []).flatMap((row: any) => {
    if (typeof row.organization !== "string" || !isOfficialUrl(row.source_url)) return [];
    const isVerified = row.verification_status === "verified";
    const fields: Record<string, string> = {};
    const dateStatuses: Record<string, "verified" | "unverified"> = {};
    const dateAliases: Record<(typeof DATE_FIELDS)[number], string[]> = {
      start: ["start", "formStartDate", "form_start_date", "applicationStart", "application_start", "application_start_date"],
      last: ["last", "lastDate", "applicationEnd", "application_end", "applicationEndDate", "last_date", "lastDateToApply"],
      correction: ["correction", "correctionDate", "correction_date", "correctionWindow", "correction_window", "correctionStartDate"],
      examDate: ["examDate", "exam_date", "dateOfExam"],
      admit: ["admit", "admitCardDate", "admit_card_date", "hallTicketDate"],
      result: ["result", "resultDate", "result_date"]
    };
    for (const field of DATE_FIELDS) {
      const dates = row.candidate_dates && typeof row.candidate_dates === "object" ? row.candidate_dates : {};
      const alias = dateAliases[field].find(name => dates[name] !== undefined && dates[name] !== null && dates[name] !== "");
      const entry = alias ? dates[alias] : undefined;
      const entryDate = typeof entry === "string" ? entry : entry && typeof entry === "object" ? entry.date : undefined;
      // Support canonical and legacy aliases, including structured date records.
      // The recruitment row itself must still have a verified/pending-review status
      // and an allowlisted official source URL.
      if (validDate(entryDate) && (typeof entry === "string" || entry.status === "verified" || entry.status === "confirmed" || isVerified)) {
        fields[field] = entryDate;
        dateStatuses[field] = isVerified ? "verified" : "unverified";
        continue;
      }
      // Tentative estimates require a rationale and an official source, and remain
      // visibly unverified in the public register.
      if (entry && typeof entry === "object" && validDate(entry.date)
          && entry.status === "expected"
          && typeof entry.rationale === "string" && entry.rationale.trim()
          && isOfficialUrl(entry.source_url || row.source_url)) {
        fields[field] = "Expected (Tentative): " + entry.date;
        dateStatuses[field] = "unverified";
      }
    }
    return Object.keys(fields).length ? [{ exam: row.organization, fields, dateStatuses, verificationStatus: isVerified ? "verified" : "unverified", sourceUrl: row.source_url }] : [];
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
      const dateStatuses: Record<string, "verified" | "unverified"> = {};
      for (const field of DATE_FIELDS) {
        const entry = candidate.fields?.[field];
        const evidence = candidate.evidence?.[field];
        if (validDate(entry) && evidence?.verified === true && isOfficialUrl(evidence?.url)) {
          fields[field] = entry;
          dateStatuses[field] = "verified";
          continue;
        }
        const expected = candidate.expected?.[field];
        if (expected && validDate(expected.date)
            && typeof expected.rationale === "string" && expected.rationale.trim()
            && isOfficialUrl(expected.url)) {
          fields[field] = "Expected (Tentative): " + expected.date;
          dateStatuses[field] = "unverified";
        }
      }
      return Object.keys(fields).length ? [{ exam: candidate.exam.trim(), fields, dateStatuses, verificationStatus: "verified" }] : [];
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
