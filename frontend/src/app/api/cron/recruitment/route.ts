import { NextRequest, NextResponse } from "next/server";
import { runRecruitmentGraph } from "@/lib/recruitment-langgraph";
import { persistRecruitmentRun } from "@/lib/recruitment-persistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (process.env.RECRUITMENT_DISCOVERY_ENABLED !== "true") {
    return NextResponse.json({ disabled: true, reason: "Recruitment discovery is disabled to prevent external API charges." }, { status: 503 });
  }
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
    const persistence = result.pendingReview.length
      ? await persistRecruitmentRun(result.pendingReview)
      : { saved: 0, skipped: false, failures: [] };
    return NextResponse.json({
      runId: result.runId,
      completedAt: result.completedAt,
      enginesChecked: result.engineResults.length,
      noticesDiscovered: result.pendingReview.length,
      persistence,
      errors: result.errors,
      status: "discovery_saved_for_review",
      note: "Discovery candidates do not update public Exam Register dates until an owner verifies the official notice."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scheduled recruitment scan failed." }, { status: 502 });
  }
}
