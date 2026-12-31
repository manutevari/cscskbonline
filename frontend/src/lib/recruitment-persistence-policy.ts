export type ExistingRecruitmentRecord = { id?: string; verification_status?: string | null; content_hash?: string | null; candidate_dates?: Record<string, string | null> | null } | null;

export function shouldProtectVerifiedRecord(existing: ExistingRecruitmentRecord, incomingHash: string): boolean {
  return Boolean(existing?.id && existing.verification_status === "verified" && existing.content_hash !== incomingHash);
}

export function buildExtractedCandidateDates(
  extracted: Record<string, string | null | undefined>,
  normalize: (value: string | null | undefined) => string | null,
): Record<string, string> {
  const values: Record<string, string | null | undefined> = {
    start: extracted.formStartDate, last: extracted.lastDate, correction: extracted.correctionDate,
    examDate: extracted.examDate, admit: extracted.admitCardDate, result: extracted.resultDate,
  };
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, normalize(value)])
    .filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}
