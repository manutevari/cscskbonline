import { runSupervisorRecoveryGraph } from "@/lib/recruitment-supervisor-graph";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type FailureKind = "configuration" | "schema_or_query" | "permission" | "transient" | "invalid_payload" | "unknown";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function classify(status: number, body: string): FailureKind {
  const text = body.toLowerCase();
  if (status === 401 || status === 403 || text.includes("permission denied") || text.includes("rls")) return "permission";
  if (status === 400 || text.includes("column") && (text.includes("does not exist") || text.includes("schema cache")) || text.includes("invalid input syntax") || text.includes("failed to parse")) return "schema_or_query";
  if (status === 408 || status === 429 || status >= 500) return "transient";
  return "unknown";
}

async function requestWithBoundedRetry(url: URL, key: string) {
  const delays = [0, 400, 1200];
  let last: { status: number; body: string; attempt: number } | null = null;
  for (let i = 0; i < delays.length; i++) {
    if (delays[i]) await sleep(delays[i]);
    try {
      const response = await fetch(url, {
        headers: { apikey: key, Authorization: `Bearer ${key}`, Range: "0-0", "Range-Unit": "items" },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      const body = await response.text();
      if (response.ok) {
        let parsed: unknown;
        try { parsed = JSON.parse(body); } catch { return { ok: false as const, status: response.status, body: "Response was not valid JSON.", attempt: i + 1, kind: "invalid_payload" as FailureKind }; }
        if (!Array.isArray(parsed)) return { ok: false as const, status: response.status, body: "Expected a JSON array from PostgREST.", attempt: i + 1, kind: "invalid_payload" as FailureKind };
        return { ok: true as const, status: response.status, count: parsed.length, attempt: i + 1 };
      }
      last = { status: response.status, body, attempt: i + 1 };
      const kind = classify(response.status, body);
      // Do not retry a deterministic bad query or access-control failure.
      if (kind !== "transient") return { ok: false as const, ...last, kind };
    } catch (error) {
      last = { status: 0, body: error instanceof Error ? error.message : "Network error.", attempt: i + 1 };
      // Network failures are transient and get bounded retry.
    }
  }
  return { ok: false as const, ...(last || { status: 0, body: "No response.", attempt: delays.length }), kind: "transient" as FailureKind };
}

export async function GET() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) {
    return NextResponse.json({
      healthy: false, agent: "recovery", state: "needs_intervention", kind: "configuration",
      message: "Supabase server URL or service-role credential is missing. Configure server environment variables; no records were fabricated.",
      retries: 0, checkedAt: new Date().toISOString(),
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const url = new URL(base.replace(/\\/$/, "") + "/rest/v1/recruitment_documents");
  // Minimal probe: check endpoint/table availability using only a confirmed existing column.
  url.searchParams.set("select", "id");
  url.searchParams.set("limit", "1");
  const result = await requestWithBoundedRetry(url, key);
  if (result.ok) {
    return NextResponse.json({
      healthy: true, agent: "recovery", state: "healthy", kind: "none",
      message: "Read-only Supabase probe succeeded.",
      recordsProbed: result.count, attempts: result.attempt, checkedAt: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  }

  const graphResult = await runSupervisorRecoveryGraph({ httpStatus: result.status, detail: result.body.slice(0, 1200) });
  const actionable = result.kind === "schema_or_query"
    ? "Inspect the PostgREST error detail and compare requested columns/filters with information_schema. Structural fixes require an approved migration or query edit."
    : result.kind === "permission"
    ? "Check service-role secret configuration and Supabase policies/privileges. Do not weaken RLS automatically."
    : result.kind === "transient"
    ? "Bounded retry exhausted. Check Supabase availability, network and rate limits."
    : "Inspect the returned error detail and API contract.";
  return NextResponse.json({
    healthy: false, agent: "recovery", state: result.kind === "transient" ? "retry_exhausted" : "needs_intervention",
    kind: result.kind, httpStatus: result.status, attempts: result.attempt,
    errorDetail: result.body.slice(0, 1200), recommendedAction: graphResult.recommendedAction || actionable,
    langGraphDiagnosis: graphResult.diagnosis, retryPolicy: graphResult.retryPolicy, writesAllowed: graphResult.writesAllowed,
    checkedAt: new Date().toISOString(), writesPerformed: false,
  }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
