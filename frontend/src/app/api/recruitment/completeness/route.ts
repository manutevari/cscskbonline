import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const FIELDS = ["age_eligibility","fee_structure","qualification","application_start","application_end","correction_date","exam_date","admit_card_url","result_url"] as const;
type Field = typeof FIELDS[number];

function present(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as object).length > 0;
  return true;
}
function hasDate(dates: Record<string, unknown>, keys: string[]): boolean {
  return keys.some((key) => present(dates[key]));
}
const EVIDENCE_PATTERNS: Record<"age_eligibility"|"fee_structure"|"qualification", RegExp[]> = {
  age_eligibility: [/age\s*(?:limit|criteria|eligibility|relaxation)/i, /minimum\s+age|maximum\s+age/i, /born\s+between/i, /आयु\s*सीमा|न्यूनतम\s*आयु|अधिकतम\s*आयु/i],
  fee_structure: [/application\s+fee|examination\s+fee|fee\s+details|category[- ]wise\s+fee/i, /general\s*\/\s*obc|sc\s*\/\s*st\s*fee|₹\s*\d|rs\.?\s*\d/i, /आवेदन\s*शुल्क|परीक्षा\s*शुल्क/i],
  qualification: [/educational\s+qualification|essential\s+qualification|minimum\s+qualification|eligibility\s+criteria/i, /degree|diploma|10\s*\+\s*2|graduation|post[- ]graduation|ITI|B\.Ed|B\.Tech/i, /शैक्षिक\s*योग्यता|न्यूनतम\s*योग्यता/i],
};
function evidenceFor(raw: unknown, field: "age_eligibility"|"fee_structure"|"qualification"): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  const text = raw.normalize("NFKC").replace(/\u00a0/g, " ");
  const lines = text.split(/[\r\n]+/).map((line) => line.trim()).filter(Boolean);
  const hits: string[] = [];
  for (const line of lines) {
    if (EVIDENCE_PATTERNS[field].some((pattern) => pattern.test(line))) {
      hits.push(line.slice(0, 260));
      if (hits.length >= 5) break;
    }
  }
  if (!hits.length) {
    const compact = text.replace(/\s+/g, " ");
    for (const pattern of EVIDENCE_PATTERNS[field]) {
      const match = compact.match(pattern);
      if (match?.index != null) hits.push(compact.slice(Math.max(0, match.index - 90), Math.min(compact.length, match.index + 180)));
      if (hits.length >= 3) break;
    }
  }
  return [...new Set(hits)];
}
function presence(row: any): Record<Field, boolean> {
  const dates = row.candidate_dates && typeof row.candidate_dates === "object" ? row.candidate_dates : {};
  return {
    age_eligibility: false,
    fee_structure: false,
    qualification: false,
    application_start: hasDate(dates, ["start","formStartDate","form_start_date","applicationStartDate","application_start"]),
    application_end: hasDate(dates, ["last","lastDate","applicationEndDate","last_date","lastDateToApply"]),
    correction_date: hasDate(dates, ["correction","correctionDate","correction_date","correctionWindow","correctionEndDate"]),
    exam_date: hasDate(dates, ["examDate","exam_date","dateOfExam","examinationDate","examSchedule"]),
    admit_card_url: false,
    result_url: false,
  };
}
export async function GET() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return NextResponse.json({ error: "Server Supabase credentials are not configured." }, { status: 503 });
  try {
    const url = new URL(base.replace(/\/$/, "") + "/rest/v1/recruitment_documents");
    url.searchParams.set("select", "id,organization,title,source_url,category,verification_status,candidate_dates,raw_text");
    url.searchParams.set("verification_status", "in.(verified,pending_review,discovery_lead,conflicting,archived)");
    url.searchParams.set("order", "last_seen_at.desc");
    const records: any[] = [];
    const size = 200;
    for (let offset = 0; ; offset += size) {
      const response = await fetch(url, { headers: { apikey: key, Authorization: "Bearer " + key, Range: `${offset}-${offset + size - 1}`, "Range-Unit": "items" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`Supabase query failed (HTTP ${response.status}): ${(await response.text()).slice(0, 800)}`);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error("Supabase returned a non-array payload.");
      records.push(...batch);
      if (batch.length < size) break;
    }
    const totals: Record<Field, { stored: number; missing: number; evidenceCandidates: number }> = Object.fromEntries(FIELDS.map((field) => [field, { stored: 0, missing: 0, evidenceCandidates: 0 }])) as any;
    const gaps = records.map((row) => {
      const fields = presence(row);
      const evidence = {
        age_eligibility: evidenceFor(row.raw_text, "age_eligibility"),
        fee_structure: evidenceFor(row.raw_text, "fee_structure"),
        qualification: evidenceFor(row.raw_text, "qualification"),
      };
      for (const field of FIELDS) {
        const stored = fields[field];
        if (stored) totals[field].stored++; else totals[field].missing++;
        if (field in evidence && evidence[field as keyof typeof evidence].length) totals[field].evidenceCandidates++;
      }
      const missingFields = FIELDS.filter((field) => !fields[field]);
      const missingStructured = (["age_eligibility","fee_structure","qualification"] as const).filter((field) => !fields[field]);
      return {
        documentId: row.id, organization: row.organization, title: row.title, category: row.category,
        sourceUrl: row.source_url, verificationStatus: row.verification_status,
        missingFields,
        evidenceCandidates: Object.fromEntries(missingStructured.map((field) => [field, evidence[field]])),
        evidenceCandidateFields: missingStructured.filter((field) => evidence[field].length > 0),
        rawTextAvailable: typeof row.raw_text === "string" && row.raw_text.trim().length > 0,
      };
    }).filter((row) => row.missingFields.length > 0);
    return NextResponse.json({
      generatedAt: new Date().toISOString(), totalRecords: records.length,
      completeRecords: records.length - gaps.length, incompleteRecords: gaps.length,
      fieldTotals: totals, gaps,
      auditNotes: ["Age, category-wise fees, and qualification are not persisted as structured columns in the current migration; evidenceCandidates are heuristic text matches, not verified facts.", "Category here is the recruitment grouping field, not reservation category. Fee evidence candidates should be reviewed for General/OBC/SC/ST/EWS/PwBD breakdowns.", "No records were modified."],
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Completeness audit failed." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
