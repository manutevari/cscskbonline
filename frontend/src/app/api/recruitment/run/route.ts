import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";
import { runRecruitmentGraph } from "@/lib/recruitment-langgraph";
import { hasTavilyApiKey } from "@/lib/tavily-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const actor = authenticateMarketingActor(request);
  if (!actor || actor.role !== "owner_admin") return unauthorized();
  if (!hasTavilyApiKey()) {
    return NextResponse.json({ error: "Tavily API key is not configured.", setupRequired: true }, { status: 503 });
  }
  try {
    const result = await runRecruitmentGraph();
    return NextResponse.json({
      runId: result.runId,
      completedAt: result.completedAt,
      engineCount: result.engineResults.length,
      noticeCount: result.notices.length,
      pendingReviewCount: result.pendingReview.length,
      errors: result.errors,
      notices: result.pendingReview.map(({ text, chunks, ...notice }) => notice),
      persistence: "disabled_until_supabase_schema_and_credentials_are_verified",
      message: "Discovery results are pending human verification. No public register rows were changed.",
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Recruitment workflow failed." }, { status: 502 });
  }
}
