import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const FIELDS = [
  "age_eligibility", "fee_structure", "qualification",
  "application_start", "application_end", "correction_date",
  "exam_date", "admit_card_url", "result_url",
] as const;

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
function presence(row: any): Record<string, boolean> {
  const dates = row.candidate_dates && typeof row.candidate_dates === "object" ? row.candidate_dates : {};
  return {
    age_eligibility: present(row.age_eligibility),
    fee_structure: present(row.fee_structure),
    qualification: present(row.qualification),
    application_start: hasDate(dates, ["start", "formStartDate", "form_start_date", "applicationStartDate", "application_start"]),
    application_end: hasDate(dates, ["last", "lastDate", "applicationEndDate", "last_date", "lastDateToApply"]),
    correction_date: hasDate(dates, ["correction", "correctionDate", "correction_date", "correctionWindow", "correctionEndDate"]),
    exam_date: hasDate(dates, ["examDate", "exam_date", "dateOfExam", "examinationDate", "examSchedule"]),
    admit_card_url: present(row.admit_card_url),
    result_url: present(row.result_url),
  };
}
export async function GET() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return NextResponse.json({ error: "Server Supabase credentials are not configured." }, { status: 503 });

  try {
    const url = new URL(base.replace(/\/$/, "") + "/rest/v1/recruitment_documents");
    url.searchParams.set("select", "id,organization,title,source_url,verification_status,candidate_dates,age_eligibility,fee_structure,qualification,admit_card_url,result_url");
    url.searchParams.set("verification_status", "in.(verified,pending_review,discovery_lead,conflicting,archived)");
    url.searchParams.set("order", "last_seen_at.desc");
    const records: any[] = [];
    const size = 200;
    for (let offset = 0; ; offset += size) {
      const response = await fetch(url, {
        headers: { apikey: key, Authorization: "Bearer " + key, Range: `${offset}-${offset + size - 1}`, "Range-Unit": "items" },
        cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`Supabase query failed (HTTP ${response.status}): ${(await response.text()).slice(0, 800)}`);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error("Supabase returned a non-array payload.");
      records.push(...batch);
      if (batch.length < size) break;
    }
    const totals: Record<string, { present: number; missing: number }> = Object.fromEntries(FIELDS.map((field) => [field, { present: 0, missing: 0 }]));
    const gaps = records.map((row) => {
      const fields = presence(row);
      for (const field of FIELDS) fields[field] ? totals[field].present++ : totals[field].missing++;
      return {
        documentId: row.id, organization: row.organization, title: row.title,
        sourceUrl: row.source_url, verificationStatus: row.verification_status,
        missingFields: FIELDS.filter((field) => !fields[field]),
      };
    }).filter((row) => row.missingFields.length > 0);
    return NextResponse.json({
      generatedAt: new Date().toISOString(), totalRecords: records.length,
      completeRecords: records.length - gaps.length, incompleteRecords: gaps.length,
      fieldTotals: totals, gaps,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Completeness audit failed." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
