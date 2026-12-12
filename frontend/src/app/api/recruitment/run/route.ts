import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";
import { runRecruitmentGraph } from "@/lib/recruitment-langgraph";
import { persistRecruitmentRun } from "@/lib/recruitment-persistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const actor = authenticateMarketingActor(request);
  if (!actor || actor.role !== "owner_admin") return unauthorized();
  if (process.env.RECRUITMENT_DISCOVERY_ENABLED !== "true") {
    return NextResponse.json({ error: "Recruitment discovery is disabled to prevent external API charges. Enable it only after configuring an approved provider and budget.", setupRequired: true }, { status: 503 });
  }
  try {
    const result = await runRecruitmentGraph();
    let persistence: unknown = { saved: 0, skipped: true, reason: "Database persistence is not configured." };
    if (result.pendingReview.length && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        persistence = await persistRecruitmentRun(result.pendingReview);
      } catch (error) {
        persistence = { saved: 0, skipped: true, reason: error instanceof Error ? error.message : "Persistence failed." };
      }
    }
    return NextResponse.json({
      runId: result.runId,
      completedAt: result.completedAt,
      engineCount: result.engineResults.length,
      noticeCount: result.notices.length,
      pendingReviewCount: result.pendingReview.length,
      errors: result.errors,
      notices: result.pendingReview.map(({ text, chunks, ...notice }) => notice),
      persistence,
      message: "Discovery results are pending human verification. No public Exam Register dates are changed automatically.",
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Recruitment workflow failed." }, { status: 502 });
  }
}
