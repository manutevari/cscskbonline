import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

export type RecoveryKind = "configuration" | "schema_or_query" | "permission" | "transient" | "invalid_payload" | "unknown";
const RecoveryState = Annotation.Root({
  httpStatus: Annotation<number>,
  detail: Annotation<string>,
  kind: Annotation<RecoveryKind>,
  diagnosis: Annotation<string>,
  recommendedAction: Annotation<string>,
  retryPolicy: Annotation<"bounded_retry" | "no_retry" | "human_approval">,
  writesAllowed: Annotation<boolean>,
});

function classifyNode(state: typeof RecoveryState.State) {
  const text = state.detail.toLowerCase();
  const status = state.httpStatus;
  let kind: RecoveryKind = "unknown";
  if (status === 0 || status === 408 || status === 429 || status >= 500 || /timeout|network|fetch failed|temporarily unavailable/.test(text)) kind = "transient";
  else if (status === 401 || status === 403 || /permission denied|row level security|rls|unauthorized|forbidden/.test(text)) kind = "permission";
  else if (status === 400 || /column .* does not exist|schema cache|invalid input syntax|failed to parse|unknown column|invalid filter/.test(text)) kind = "schema_or_query";
  else if (/not valid json|expected.*array|invalid payload/.test(text)) kind = "invalid_payload";
  return { kind };
}

function diagnosisNode(state: typeof RecoveryState.State) {
  switch (state.kind) {
    case "schema_or_query":
      return {
        diagnosis: "Deterministic PostgREST query/schema failure. The underlying error detail should be checked against the live information_schema and requested projection/filter. Repeating the same query will not repair it.",
        recommendedAction: "Compare select columns and filters to the current database schema. If a migration is needed, prepare it as a draft and require human approval before applying.",
        retryPolicy: "human_approval" as const,
        writesAllowed: false,
      };
    case "permission":
      return {
        diagnosis: "Authorization, credential, or RLS policy failure.",
        recommendedAction: "Validate server-side secret configuration and least-privilege grants/RLS. Do not disable RLS or expose service-role keys.",
        retryPolicy: "human_approval" as const,
        writesAllowed: false,
      };
    case "transient":
      return {
        diagnosis: "Likely temporary network, timeout, rate-limit, or service availability failure.",
        recommendedAction: "Use bounded exponential backoff with a small retry budget; after exhaustion, log and escalate.",
        retryPolicy: "bounded_retry" as const,
        writesAllowed: false,
      };
    case "invalid_payload":
      return {
        diagnosis: "The response shape does not satisfy the endpoint contract.",
        recommendedAction: "Inspect the API response schema and validate it at the boundary; do not treat malformed payload as recruitment data.",
        retryPolicy: "no_retry" as const,
        writesAllowed: false,
      };
    case "configuration":
      return {
        diagnosis: "Required server configuration is missing.",
        recommendedAction: "Set the server-only Supabase URL and service-role secret in the environment; never use NEXT_PUBLIC for service-role credentials.",
        retryPolicy: "human_approval" as const,
        writesAllowed: false,
      };
    default:
      return {
        diagnosis: "Failure could not be safely classified from the supplied status/detail.",
        recommendedAction: "Capture a sanitized diagnostic detail and escalate for review; do not guess a repair.",
        retryPolicy: "no_retry" as const,
        writesAllowed: false,
      };
  }
}

const graph = new StateGraph(RecoveryState)
  .addNode("classify_failure", classifyNode)
  .addNode("diagnose_and_plan", diagnosisNode)
  .addEdge(START, "classify_failure")
  .addEdge("classify_failure", "diagnose_and_plan")
  .addEdge("diagnose_and_plan", END)
  .compile();

export async function runSupervisorRecoveryGraph(input: { httpStatus: number; detail: string }) {
  return graph.invoke({ ...input, kind: "unknown", diagnosis: "", recommendedAction: "", retryPolicy: "no_retry", writesAllowed: false });
}
