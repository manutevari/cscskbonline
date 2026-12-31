import test from "node:test";
import assert from "node:assert/strict";
import {
  RecruitmentDateExtractionSchema,
  validateEvidence,
} from "./recruitment-date-schema";
import { parseRecruitmentModelJson } from "./recruitment-extraction-graph";

const fields = ["formStartDate", "lastDate", "correctionDate", "examDate", "admitCardDate", "resultDate"] as const;
function fixture(): RecruitmentDateExtraction {
  const emptyEvidence = { excerpt: "", confidence: 0 };
  return {
    dates: {
      formStartDate: null,
      lastDate: "31 January 2027",
      correctionDate: null,
      examDate: null,
      admitCardDate: null,
      resultDate: null,
    },
    evidence: {
      formStartDate: emptyEvidence,
      lastDate: { excerpt: "Last date to apply: 31 January 2027", confidence: 0.9 },
      correctionDate: emptyEvidence,
      examDate: emptyEvidence,
      admitCardDate: emptyEvidence,
      resultDate: emptyEvidence,
    },
  };
}mport test from "node:test";
import assert from "node:assert/strict";
import {
  RecruitmentDateExtractionSchema,
  validateEvidence,
} from "./recruitment-date-schema";
import { parseRecruitmentModelJson } from "./recruitment-extraction-graph";

const fields = ["formStartDate", "lastDate", "correctionDate", "examDate", "admitCardDate", "resultDate"] as const;
function fixture() {
  const dates = Object.fromEntries(fields.map((field) => [field, null])) as Record<(typeof fields)[number], string | null>;
  const evidence = Object.fromEntries(fields.map((field) => [field, { excerpt: "", confidence: 0 }]));
  dates.lastDate = "31 January 2027";
  evidence.lastDate = { excerpt: "Last date to apply: 31 January 2027", confidence: 0.9 };
  return { dates, evidence };
}

test("safe JSON parser accepts plain JSON", () => {
  assert.deepEqual(parseRecruitmentModelJson('{"ok":true}'), { ok: true });
});

test("safe JSON parser accepts fenced JSON", () => {
  assert.deepEqual(parseRecruitmentModelJson('```json\n{"ok":true}\n```'), { ok: true });
});

test("safe JSON parser extracts a JSON object surrounded by provider prose", () => {
  assert.deepEqual(parseRecruitmentModelJson('Result:\n{"ok":true}\nDone'), { ok: true });
});

test("safe JSON parser rejects empty and malformed content", () => {
  assert.throws(() => parseRecruitmentModelJson("  "), /JSON_EMPTY/);
  assert.throws(() => parseRecruitmentModelJson('{"ok":'), /JSON_INVALID/);
});

test("Zod schema accepts the six-field extraction shape", () => {
  assert.equal(RecruitmentDateExtractionSchema.safeParse(fixture()).success, true);
});

test("Zod schema rejects missing date fields and invalid confidence", () => {
  const invalid = fixture();
  delete (invalid.dates as Record<string, unknown>).examDate;
  invalid.evidence.lastDate.confidence = 2;
  assert.equal(RecruitmentDateExtractionSchema.safeParse(invalid).success, false);
});

test("evidence validation rejects dates without verbatim source evidence", () => {
  const value = fixture();
  const validated = validateEvidence(value, "The application deadline is 30 January 2027.");
  assert.equal(validated.dates.lastDate, null);
  assert.equal(validated.evidence.lastDate.confidence, 0);
});

test("evidence validation preserves exact source-backed dates", () => {
  const value = fixture();
  const validated = validateEvidence(value, "Notice. Last date to apply: 31 January 2027. Other details.");
  assert.equal(validated.dates.lastDate, "31 January 2027");
  assert.equal(validated.evidence.lastDate.confidence, 0.9);
});
