export type RecruitmentParsingStage = "provider" | "json_parse" | "schema_validation" | "evidence_validation";

export type RecruitmentParsingAuditRecord = {
  event: "success" | "retry" | "fallback";
  stage: RecruitmentParsingStage;
  attempt: number;
  code: string;
  timestamp: string;
};

const SAFE_CODES = new Set([
  "PROVIDER_HTTP_ERROR", "PROVIDER_TIMEOUT", "PROVIDER_EMPTY_CONTENT",
  "JSON_INVALID", "JSON_EMPTY", "SCHEMA_INVALID", "EVIDENCE_REJECTED",
]);

/** Emits metadata only; never logs notice text, provider payloads, URLs, or credentials. */
export function auditRecruitmentParsing(
  record: Omit<RecruitmentParsingAuditRecord, "timestamp">,
): void {
  const safeCode = SAFE_CODES.has(record.code) ? record.code : "UNKNOWN";
  const safeRecord: RecruitmentParsingAuditRecord = {
    event: record.event,
    stage: record.stage,
    attempt: Math.max(0, Math.min(2, Math.trunc(record.attempt))),
    code: safeCode,
    timestamp: new Date().toISOString(),
  };
  console.info("[RECRUITMENT_PARSING_AUDIT]", JSON.stringify(safeRecord));
}
