import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const DATE_KEYS = ["start", "last", "correction", "examDate", "admit", "result"] as const;
const DATE_ALIASES: Record<(typeof DATE_KEYS)[number], string[]> = {
  start: ["start", "formStart", "formStartDate", "form_start_date", "applicationStart", "applicationStartDate"],
  last: ["last", "lastDate", "last_date", "applicationEnd", "applicationEndDate", "lastDateToApply"],
  correction: ["correction", "correctionDate", "correction_date", "correctionStartDate", "correctionWindow"],
  examDate: ["examDate", "exam_date", "dateOfExam"],
  admit: ["admit", "admitCardDate", "admit_card_date", "hallTicketDate"],
  result: ["result", "resultDate", "result_date"]
};

function pick(record: any, keys: string[]) {
  for (const key of keys) {
    const value = record?.[key] ?? record?.dates?.[key] ?? record?.fields?.[key] ?? record?.candidate_dates?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}
function dateText(value: any): string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  if (value && typeof value === "object") {
    const v = value.date ?? value.value ?? value.display;
    return typeof v === "string" ? v.trim() || undefined : undefined;
  }
  return undefined;
}
function mapRecord(raw: any) {
  if (!raw || typeof raw !== "object") return null;
  const exam = raw.exam ?? raw.title ?? raw.name ?? raw.recruitmentName ?? raw.postName ?? raw.organization;
  if (typeof exam !== "string" || !exam.trim()) return null;
  const fields: Record<string, string> = {};
  const dateStatuses: Record<string, "verified" | "unverified"> = {};
  for (const key of DATE_KEYS) {
    const value = dateText(pick(raw, DATE_ALIASES[key]));
    if (value) {
      fields[key] = value;
      const status = pick(raw, [key + "Status", key + "_status"]);
      dateStatuses[key] = status === "unverified" || status === "pending_review" ? "unverified" : "verified";
    }
  }
  return {
    exam: exam.trim(),
    cat: raw.cat ?? raw.category ?? raw.department ?? "Recruitment",
    age: raw.age ?? raw.ageLimit ?? raw.age_limit ?? "—",
    fee: raw.fee ?? raw.applicationFee ?? raw.application_fee ?? "—",
    qual: raw.qual ?? raw.qualification ?? raw.eligibility ?? "—",
    url: raw.url ?? raw.sourceUrl ?? raw.source_url ?? raw.officialUrl ?? "",
    fields,
    dateStatuses,
    verificationStatus: raw.verificationStatus ?? raw.verification_status ?? "unverified",
    source: "supervisor_direct"
  };
}

export async function GET() {
  const source = process.env.SUPERVISOR_RECRUITMENT_SOURCE_URL;
  if (!source) return NextResponse.json(
    { error: "Supervisor source is not configured. Set SUPERVISOR_RECRUITMENT_SOURCE_URL to its HTTPS JSON endpoint.", records: [], source: "supervisor_direct" },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
  try {
    const url = new URL(source);
    if (url.protocol !== "https:") throw new Error("Configured supervisor source must use HTTPS.");
    const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error("Supervisor source returned HTTP " + response.status + ".");
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload?.records ?? payload?.data ?? payload?.jobs;
    if (!Array.isArray(rows)) throw new Error("Supervisor source returned unsupported JSON; expected an array or records/data/jobs array.");
    const records = rows.map(mapRecord).filter(Boolean);
    return NextResponse.json({ updatedAt: new Date().toISOString(), records, count: records.length, status: "supervisor_direct_feed", source: "supervisor_direct" }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown fetch error.";
    return NextResponse.json({ error: "Direct supervisor fetch failed: " + message, records: [], source: "supervisor_direct" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
