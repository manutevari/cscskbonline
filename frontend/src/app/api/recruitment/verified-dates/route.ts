import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const DATE_FIELDS = ["start", "last", "correction", "examDate", "admit", "result"] as const;
const DATE_ALIASES: Record<(typeof DATE_FIELDS)[number], string[]> = {
  start: ["start", "formStartDate", "form_start_date", "applicationStart", "application_start", "applicationStartDate"],
  last: ["last", "lastDate", "applicationEnd", "application_end", "applicationEndDate", "last_date", "lastDateToApply"],
  correction: ["correction", "correctionDate", "correction_date", "correctionWindow", "correction_window", "correctionStartDate"],
  examDate: ["examDate", "exam_date", "dateOfExam"],
  admit: ["admit", "admitCardDate", "admit_card_date", "hallTicketDate"],
  result: ["result", "resultDate", "result_date"]
};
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
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && OFFICIAL_DOMAINS.some(domain => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}
function validIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function getDateEntry(dates: any, aliases: string[]) {
  for (const alias of aliases) {
    if (dates?.[alias] !== undefined && dates?.[alias] !== null && dates?.[alias] !== "") return dates[alias];
  }
  return undefined;
}
function classifyRailwayRecord(row: any): string {
  let decodedPath = "";
  try { decodedPath = decodeURIComponent(new URL(row.source_url).pathname).toLowerCase(); } catch { decodedPath = String(row.source_url || "").toLowerCase(); }
  const notice = (decodedPath + " " + String(row.title || "").toLowerCase()).replace(/\+/g, " ");
  if (/\b(?:03[-/]je|rrb[-_/ ]?je|junior engineer)\b/.test(notice)) return "RRB JE";
  if (/\b(?:01[-/]alp|rrb[-_/ ]?alp|assistant loco pilot)\b/.test(notice)) return "RRB ALP";
  if (/\b(?:ntpc|non[- ]technical popular categories)\b/.test(notice)) return "RRB NTPC";
  return "";
}
function validDateForField(field: typeof DATE_FIELDS[number], value: string): boolean {
  if (!validIsoDate(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  const now = new Date();
  const year = date.getUTCFullYear();
  if (year < 2000 || year > now.getUTCFullYear() + 5) return false;
  if (field === "result" && value > now.toISOString().slice(0, 10)) return false;
  if (field === "last" && value < "2000-01-01") return false;
  return true;
}
function sourceField(text: unknown, labels: RegExp, maxLength = 220): string {
  if (typeof text !== "string" || !text.trim()) return "—";
  const normalized = text.replace(/\\s+/g, " ").replace(/\\u00a0/g, " ").trim();
  const match = normalized.match(labels);
  if (!match?.[1]) return "—";
  return match[1].replace(/\\s+/g, " ").trim().slice(0, maxLength) || "—";
}
function extractSourceMetadata(rawText: unknown) {
  return {
    age: sourceField(rawText, /(?:age limit|age criteria|age requirement|आयु सीमा)\\s*[:—-]?\\s*([^.;]{4,220})/i),
    fee: sourceField(rawText, /(?:application fee|exam fee|fee details|application fees|आवेदन शुल्क)\\s*[:—-]?\\s*([^.;]{4,220})/i),
    qual: sourceField(rawText, /(?:educational qualification|qualification required|minimum qualification|eligibility criteria|शैक्षणिक योग्यता)\\s*[:—-]?\\s*([^.;]{4,220})/i),
  };
}
function mapSupervisorDocument(row: any) {
  if (!row || typeof row.organization !== "string" || !row.organization.trim() || !isOfficialUrl(row.source_url)) return null;
  if (!["verified", "pending_review"].includes(row.verification_status)) return null;

  const dates = row.candidate_dates && typeof row.candidate_dates === "object" ? row.candidate_dates : {};
  const fields: Record<string, string> = {};
  const dateStatuses: Record<string, "verified" | "unverified"> = {};
  for (const field of DATE_FIELDS) {
    const entry = getDateEntry(dates, DATE_ALIASES[field]);
    const date = typeof entry === "string" ? entry : entry && typeof entry === "object" ? entry.date : undefined;
    if (typeof date === "string" && validDateForField(field, date) && (typeof entry === "string" || entry.status === "verified" || entry.status === "confirmed" || row.verification_status === "verified")) {
      fields[field] = date;
      dateStatuses[field] = row.verification_status === "verified" ? "verified" : "unverified";
      continue;
    }
    if (entry && typeof entry === "object" && typeof entry.date === "string" && validDateForField(field, entry.date) && entry.status === "expected"
      && typeof entry.rationale === "string" && entry.rationale.trim()
      && isOfficialUrl(entry.source_url || row.source_url)) {
      fields[field] = "Expected (Tentative): " + entry.date;
      dateStatuses[field] = "unverified";
    }
  }

  // Guard against cross-field date assignment: a result date preceding an application deadline is usually evidence of mismatched notice/cycle data. Keep the supported field and suppress the suspect one for review.
  if (fields.last && fields.result && fields.result < fields.last) {
    delete fields.result;
    delete dateStatuses.result;
  }
  const categoryMap: Record<string, string> = { "Uttar Pradesh State": "UP", "Uttar Pradesh": "UP" };
  return {
    id: row.id,
    exam: classifyRailwayRecord(row) || row.organization.trim(),
    noticeTitle: row.title || "",
    cat: categoryMap[row.category] || row.category || "Recruitment",
    ...extractSourceMetadata(row.raw_text),
    url: row.source_url,
    fields,
    dateStatuses,
    verificationStatus: row.verification_status === "verified" ? "verified" : "unverified",
    sourceUrl: row.source_url,
    sourceStatus: row.verification_status,
    publishedAt: row.published_at || null,
    lastSeenAt: row.last_seen_at || null,
    engineKey: row.engine_key || ""
  };
}

async function readSupervisorRecords() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Supervisor persistence source is unavailable: Supabase server credentials are not configured.");

  const url = new URL(base.replace(/\/$/, "") + "/rest/v1/recruitment_documents");
  url.searchParams.set("select", "id,organization,title,engine_key,category,source_url,candidate_dates,verification_status,published_at,last_seen_at,raw_text");
  url.searchParams.set("verification_status", "in.(verified,pending_review)");
  url.searchParams.set("order", "last_seen_at.desc,organization.asc");

  const batchSize = 500;
  const rows: any[] = [];
  for (let offset = 0; ; offset += batchSize) {
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key, Range: `${offset}-${offset + batchSize - 1}`, "Range-Unit": "items" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("Supervisor persistence source query failed (HTTP " + response.status + ").");
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error("Supervisor persistence source returned an invalid payload.");
    rows.push(...batch);
    if (batch.length < batchSize) break;
  }
  return rows.map(mapSupervisorDocument).filter(Boolean);
}

export async function GET() {
  try {
    const records = await readSupervisorRecords();
    return NextResponse.json(
      { updatedAt: new Date().toISOString(), records, count: records.length, status: "supervisor_persistence_direct", source: "langgraph_supervisor_persisted_records" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown direct supervisor source error.";
    return NextResponse.json(
      { error: "Direct supervisor feed fetch failed: " + message, records: [], source: "langgraph_supervisor_persisted_records" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
