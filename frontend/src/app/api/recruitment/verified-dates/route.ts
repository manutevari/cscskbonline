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
    for (const field of DATE_FIELDS) {
      const entry = row.candidate_dates?.[field];
      // Legacy date strings are shown for verified records and clearly marked
      // unverified for pending-review records, only when the row source is official.
      if (validDate(entry)) {
        fields[field] = entry;
        dateStatuses[field] = isVerified ? "verified" : "unverified";
        continue;
      }
      // Expected dates are shown only when the record carries a rationale and
      // its source URL is on the official-domain allowlist. The UI labels them.
      if (entry && typeof entry === "object" && validDate(entry.date)
          && entry.status === "expected"
          && typeof entry.rationale === "string" && entry.rationale.trim()
          && isOfficialUrl(entry.source_url || row.source_url)) {
        fields[field] = "Expected (Tentative): " + entry.date;
        dateStatuses[field] = isVerified ? "unverified" : "unverified";
      }
    }
    return Object.keys(fields).length ? [{ exam: row.organization, fields, dateStatuses, verificationStatus: isVerified ? "verified" : "unverified", sourceUrl: row.source_url }] : [];
  });
}

async function readUnconfirmedClaims() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return [];
  const url = new URL(base.replace(/\\/$/, "") + "/rest/v1/recruitment_date_claims");
  url.searchParams.set("select", "organization,engine_key,cycle_key,date_field,candidate_date,source_url,source_domain,source_title,claim_status,official_date,official_source_url,first_seen_at,last_seen_at");
  url.searchParams.set("order", "last_seen_at.desc");
  const response = await fetch(url, {
    headers: { apikey:key, Authorization:`Bearer ${key}`, Range:"0-999", "Range-Unit":"items" },
    cache:"no-store", signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Unconfirmed recruitment date claims could not be loaded.");
  const rows = await response.json();
  return Array.isArray(rows) ? rows.filter((row:any) =>
    typeof row.organization === "string" && typeof row.source_url === "string" &&
    !isOfficialUrl(row.source_url) && validDate(row.candidate_date) &&
    DATE_FIELDS.includes(row.date_field)
  ) : [];
}
export async function GET() {
  try {
    const databaseRecords = await readDatabaseRecords();
    if (databaseRecords !== null) {
      const claims = await readUnconfirmedClaims();
      const officialByExam = new Map<string, any>();
      for (const record of databaseRecords) officialByExam.set(record.exam, record);
      const publicClaims = claims.map((claim:any) => {
        const official = officialByExam.get(claim.organization);
        const officialDate = official?.fields?.[claim.date_field];
        const verifiedOfficial = official?.dateStatuses?.[claim.date_field] === "verified" && validDate(officialDate);
        const status = verifiedOfficial
          ? (officialDate === claim.candidate_date ? "confirmed" : "superseded")
          : "unconfirmed";
        return {
          exam:claim.organization, field:claim.date_field, candidateDate:claim.candidate_date,
          status, sourceUrl:claim.source_url, sourceTitle:claim.source_title, sourceDomain:claim.source_domain,
          firstSeenAt:claim.first_seen_at, lastSeenAt:claim.last_seen_at,
          officialDate:verifiedOfficial ? officialDate : null,
          officialSourceUrl:verifiedOfficial ? official.sourceUrl : null,
          cycleKey:claim.cycle_key
        };
      });
      const grouped = new Map<string, any>();
      for (const claim of publicClaims) {
        const record = grouped.get(claim.exam) || { exam:claim.exam, fields:{}, dateStatuses:{}, verificationStatus:"unverified", sourceUrl:claim.sourceUrl, dateHistory:{} };
        const history = record.dateHistory[claim.field] || [];
        history.push(claim);
        record.dateHistory[claim.field] = history;
        if (claim.status === "unconfirmed" && !record.fields[claim.field]) {
          record.fields[claim.field] = claim.candidateDate;
          record.dateStatuses[claim.field] = "unverified";
        }
        grouped.set(claim.exam,record);
      }
      const merged = databaseRecords.map((record:any) => {
        const claimsRecord = grouped.get(record.exam);
        if (!claimsRecord) return record;
        const dateHistory = claimsRecord.dateHistory || {};
        for (const field of DATE_FIELDS) {
          const officialDate = record.fields?.[field];
          if (record.dateStatuses?.[field] === "verified" && validDate(officialDate)) {
            claimsRecord.fields[field] = officialDate;
            claimsRecord.dateStatuses[field] = "verified";
            for (const claim of dateHistory[field] || []) {
              claim.status = claim.candidateDate === officialDate ? "confirmed" : "superseded";
              claim.officialDate = officialDate;
              claim.officialSourceUrl = record.sourceUrl;
            }
          }
        }
        return { ...record, ...claimsRecord, fields:{...claimsRecord.fields,...record.fields}, dateStatuses:{...claimsRecord.dateStatuses,...record.dateStatuses} };
      });
      const appended = [...grouped.values()].filter((r:any)=>!officialByExam.has(r.exam));
      return NextResponse.json(
        { updatedAt: new Date().toISOString(), records: [...merged,...appended], claims:publicClaims, status: "postgres_verified_feed_with_unconfirmed" },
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
