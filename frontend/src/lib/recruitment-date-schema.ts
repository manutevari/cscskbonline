import { z } from "zod";

export const DATE_FIELDS = [
  "formStartDate", "lastDate", "correctionDate",
  "examDate", "admitCardDate", "resultDate",
] as const;

export const DateFieldSchema = z.enum(DATE_FIELDS);
export type DateField = z.infer<typeof DateFieldSchema>;

const nullableDate = z.string().trim().min(1).max(100).nullable();
const evidenceSchema = z.object({
  excerpt: z.string().max(500),
  confidence: z.number().finite().min(0).max(1),
}).strict();

export const RecruitmentDateExtractionSchema = z.object({
  dates: z.object({
    formStartDate: nullableDate,
    lastDate: nullableDate,
    correctionDate: nullableDate,
    examDate: nullableDate,
    admitCardDate: nullableDate,
    resultDate: nullableDate,
  }).strict(),
  evidence: z.object({
    formStartDate: evidenceSchema,
    lastDate: evidenceSchema,
    correctionDate: evidenceSchema,
    examDate: evidenceSchema,
    admitCardDate: evidenceSchema,
    resultDate: evidenceSchema,
  }).strict(),
}).strict();

export type RecruitmentDateExtraction = z.infer<typeof RecruitmentDateExtractionSchema>;

const DATE_PATTERN = /(?:\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b|\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}\b|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b)/i;

export function isDateLike(value: string): boolean {
  return DATE_PATTERN.test(value);
}

export function normalizeEvidence(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

export function validateEvidence(
  extraction: RecruitmentDateExtraction,
  sourceText: string,
): RecruitmentDateExtraction {
  const source = normalizeEvidence(sourceText);
  const dates = { ...extraction.dates };
  const evidence = { ...extraction.evidence };
  for (const field of DATE_FIELDS) {
    const date = dates[field];
    const excerpt = evidence[field].excerpt;
    const valid = Boolean(date && isDateLike(date) && excerpt &&
      source.includes(normalizeEvidence(excerpt)) &&
      normalizeEvidence(excerpt).includes(normalizeEvidence(date)));
    if (!valid) {
      dates[field] = null;
      evidence[field] = { excerpt: "", confidence: 0 };
    }
  }
  return { dates, evidence };
}
