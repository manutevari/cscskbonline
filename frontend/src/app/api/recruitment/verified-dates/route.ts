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
  "upmsp.edu.in", "navodaya.gov.in", "licindia.in", "updeled.gov.in"
];

/**
 * Public, read-only feed for the existing Exam Register date columns.
 * Only manually reviewed records with field-level official evidence are returned.
 * Configure VERIFIED_RECRUITMENT_DATES_JSON in the deployment environment.
 */
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function officialEvidence(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const evidence = value as { url?: unknown; verified?: unknown };
  if (evidence.verified !== true || typeof evidence.url !== "string") return false;
  try {
    const parsed = new URL(evidence.url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_DOMAINS.some(domain => host === domain || host.endsWith("." + domain));
  } catch {
    return false;
  }
}

export async function GET() {
  const raw = process.env.VERIFIED_RECRUITMENT_DATES_JSON;
  if (!raw) {
    return NextResponse.json(
      { updatedAt: new Date().toISOString(), records: [], status: "no_verified_records_configured" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Feed must be a JSON array.");
    const records = parsed.flatMap((candidate: any) => {
      if (!candidate || typeof candidate.exam !== "string" || !candidate.exam.trim()) return [];
      const fields: Record<string, string> = {};
      for (const field of DATE_FIELDS) {
        const date = candidate.fields?.[field];
        if (validDate(date) && officialEvidence(candidate.evidence?.[field])) fields[field] = date;
      }
      if (!Object.keys(fields).length) return [];
      return [{ exam: candidate.exam.trim(), fields }];
    });
    return NextResponse.json(
      { updatedAt: new Date().toISOString(), records, status: "verified_feed" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Verified exam date feed is misconfigured.", records: [] },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
