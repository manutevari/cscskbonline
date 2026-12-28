import { NextRequest, NextResponse } from "next/server";
import { runSupervisorRecoveryGraph } from "@/lib/recruitment-supervisor-graph";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: NextRequest) {
  // This endpoint is diagnostic only. The caller supplies sanitized failure context.
  // It does not run database writes, migrations, or automatic permission changes.
  let body: { httpStatus?: unknown; detail?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Expected JSON { httpStatus, detail }." }, { status: 400 }); }

  if (!Number.isInteger(body.httpStatus) || typeof body.detail !== "string" || body.detail.length > 2000) {
    return NextResponse.json({ error: "httpStatus must be an integer and detail must be a string of at most 2000 characters." }, { status: 400 });
  }

  const result = await runSupervisorRecoveryGraph({
    httpStatus: body.httpStatus as number,
    detail: body.detail,
  });
  return NextResponse.json({
    agent: "langgraph_recovery_supervisor",
    state: result.retryPolicy === "bounded_retry" ? "retry_recommended" : "needs_intervention",
    ...result,
    auditedAt: new Date().toISOString(),
    writesPerformed: false,
    migrationsApplied: false,
  }, { headers: { "Cache-Control": "no-store" } });
}
