import { NextRequest, NextResponse } from "next/server";
import { runRecruitmentGraph } from "@/lib/recruitment-langgraph";
import { persistRecruitmentRun } from "@/lib/recruitment-persistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DATE_KEYS = ["formStartDate", "lastDate", "correctionDate", "examDate", "admitCardDate", "resultDate"] as const;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized scheduled job." }, { status: 401 });
  }
  if (!(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });
  }
  try {
    const result = await runRecruitmentGraph();
    const extraction = {
      noticesWithAnyDate: result.pendingReview.filter(notice => DATE_KEYS.some(key => Boolean(notice.dates?.[key]))).length,
      dateFieldsExtracted: DATE_KEYS.reduce((total, key) => total + result.pendingReview.filter(notice => Boolean(notice.dates?.[key])).length, 0),
      dateFieldsByType: Object.fromEntries(DATE_KEYS.map(key => [key, result.pendingReview.filter(notice => Boolean(notice.dates?.[key])).length])),
      noticesWithoutDates: result.pendingReview.filter(notice => !DATE_KEYS.some(key => Boolean(notice.dates?.[key]))).length,
    };
    const persistence = result.pendingReview.length
      ? await persistRecruitmentRun(result.pendingReview)
      : { saved: 0, skipped: false, failures: [], embeddingsSkipped: !process.env.OPENAI_API_KEY };
    const diagnostics = {
      runId: result.runId,
      engines: result.engineResults.map(engine => ({
        engineKey: engine.engineKey,
        noticesDiscovered: engine.notices.length,
        discoveryError: engine.error || null,
      })),
      extraction,
      persistence: {
        attempted: result.pendingReview.length,
        saved: persistence.saved,
        failed: persistence.failures.length,
        failures: persistence.failures,
        embeddingsSkipped: persistence.embeddingsSkipped,
      },
      publicPublishing: "manual_review_required",
    };
    console.info("[recruitment-cron] run diagnostics", JSON.stringify(diagnostics));
    return NextResponse.json({
      runId: result.runId,
      completedAt: result.completedAt,
      enginesChecked: result.engineResults.length,
      noticesDiscovered: result.pendingReview.length,
      extraction,
      persistence,
      errors: result.errors,
      diagnostics,
      status: "discovery_saved_for_review",
      note: "Candidates are stored for review. The public feed must not label them verified until official date evidence is confirmed."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[recruitment-cron] run failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scheduled recruitment scan failed." }, { status: 502 });
  }
}
