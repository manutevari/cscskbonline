export type SupervisorAgentName = "source_discovery" | "document_ingestion" | "rag_extraction" | "verification" | "revision" | "database_persistence" | "recovery" | "notification" | "analyst_review";
export type AgentStateStatus = "idle" | "running" | "healthy" | "retrying" | "needs_intervention" | "blocked" | "failed";
export type SupervisorDecision = { agent: SupervisorAgentName; status: AgentStateStatus; reason: string; autonomous: boolean; writesAllowed: boolean; requiresHumanApproval: boolean };

export function policyForFailure(agent: SupervisorAgentName, kind: string): SupervisorDecision {
  if (kind === "transient") return { agent, status: "retrying", reason: "Transient failure; bounded retry policy applies.", autonomous: true, writesAllowed: false, requiresHumanApproval: false };
  if (kind === "schema_or_query") return { agent, status: "needs_intervention", reason: "Deterministic schema/query failure; diagnose but do not apply migration.", autonomous: true, writesAllowed: false, requiresHumanApproval: true };
  if (kind === "permission") return { agent, status: "blocked", reason: "Credential/RLS/grant issue; do not weaken access controls automatically.", autonomous: true, writesAllowed: false, requiresHumanApproval: true };
  return { agent, status: "needs_intervention", reason: "Failure is not safely self-repairable; preserve details for analyst review.", autonomous: true, writesAllowed: false, requiresHumanApproval: true };
}
