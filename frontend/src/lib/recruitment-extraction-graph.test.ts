import test from "node:test";
import { shouldProtectVerifiedRecord, buildExtractedCandidateDates } from "./recruitment-persistence-policy.ts";
import assert from "node:assert/strict";
import {
  RecruitmentDateExtractionSchema,
  validateEvidence,
  type RecruitmentDateExtraction,
} from "./recruitment-date-schema.ts";
import { parseRecruitmentModelJson } from "./recruitment-extraction-graph.ts";
import { extractRecruitmentEligibility, extractRecruitmentNoticeMetadata } from "./recruitment-eligibility-extraction.ts";
import { redactRecruitmentPersonalData } from "./recruitment-personal-data.ts";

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

const deterministicFallback = {
  formStartDate: null,
  lastDate: "30 January 2027",
  correctionDate: null,
  examDate: null,
  admitCardDate: null,
  resultDate: null,
};

function mockProviderFailure(name = "TimeoutError"): typeof fetch {
  return async () => {
    const error = new Error("simulated provider failure");
    error.name = name;
    throw error;
  };
}

test("provider exceptions are bounded to two attempts and preserve deterministic fallback", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.OPENROUTER_API_KEY;
  const originalModel = process.env.RECRUITMENT_LLM_MODEL;
  let calls = 0;
  process.env.OPENROUTER_API_KEY = "test-only-key";
  process.env.RECRUITMENT_LLM_MODEL = "test-model";
  globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
    calls += 1;
    return mockProviderFailure()(...args);
  };
  try {
    const { runRecruitmentExtractionGraph } = await import("./recruitment-extraction-graph.ts");
    const result = await runRecruitmentExtractionGraph(
      "Official recruitment notice. Application dates are listed in this source text for retry testing.",
      deterministicFallback,
    );
    assert.equal(calls, 2);
    assert.deepEqual(result, deterministicFallback);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalApiKey;
    if (originalModel === undefined) delete process.env.RECRUITMENT_LLM_MODEL;
    else process.env.RECRUITMENT_LLM_MODEL = originalModel;
  }
});

test("provider exception followed by valid response succeeds on the second bounded attempt", async () => {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.OPENROUTER_API_KEY;
  const originalModel = process.env.RECRUITMENT_LLM_MODEL;
  let calls = 0;
  process.env.OPENROUTER_API_KEY = "test-only-key";
  process.env.RECRUITMENT_LLM_MODEL = "test-model";
  const validExtraction = fixture();
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      const error = new Error("simulated transient timeout");
      error.name = "TimeoutError";
      throw error;
    }
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify(validExtraction) } }],
      }),
    } as Response;
  };
  try {
    const { runRecruitmentExtractionGraph } = await import("./recruitment-extraction-graph.ts");
    const source = "Official notice: Last date to apply: 31 January 2027. Full details and instructions are provided here.";
    const result = await runRecruitmentExtractionGraph(source, {
      ...deterministicFallback,
      lastDate: null,
    });
    assert.equal(calls, 2);
    assert.equal(result.lastDate, "31 January 2027");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalApiKey;
    if (originalModel === undefined) delete process.env.RECRUITMENT_LLM_MODEL;
    else process.env.RECRUITMENT_LLM_MODEL = originalModel;
  }
});

test("verified records are protected from changed extraction", () => {
  assert.equal(shouldProtectVerifiedRecord({id:"v1",verification_status:"verified",content_hash:"old"}, "new"), true);
});
test("same-content verified records are not treated as revisions", () => {
  assert.equal(shouldProtectVerifiedRecord({id:"v1",verification_status:"verified",content_hash:"same"}, "same"), false);
});
test("extracted dates are isolated as a candidate payload", () => {
  assert.deepEqual(buildExtractedCandidateDates({formStartDate:"01 February 2027",lastDate:"28 February 2027",correctionDate:null,examDate:null,admitCardDate:null,resultDate:null}, x=>x||null), {start:"01 February 2027",last:"28 February 2027"});
});
test("parser rejects invalid runtime types and oversized payloads", () => {
  assert.throws(()=>parseRecruitmentModelJson(null as unknown as string), /PROVIDER_RESPONSE_INVALID/);
  assert.throws(()=>parseRecruitmentModelJson("x".repeat(20001)), /JSON_TOO_LARGE/);
});


test("eligibility extraction captures label-anchored age, fee and qualification with evidence", async () => {
  const { extractRecruitmentEligibility } = await import("./recruitment-eligibility-extraction.ts");
  const source = [
    "Official recruitment notification",
    "Age Limit: 18 to 27 years as on 01.01.2027",
    "Application Fee: General/OBC Rs. 100; SC/ST Rs. 0",
    "Educational Qualification: Bachelor degree from a recognised university",
  ].join("\n");
  const result = extractRecruitmentEligibility(source);
  assert.match(result.age || "", /18 to 27 years/);
  assert.match(result.fee || "", /Rs\. 100/);
  assert.match(result.qual || "", /Bachelor degree/);
  assert.ok(result.evidence.age?.includes("Age Limit"));
  assert.ok(result.evidence.fee?.includes("Application Fee"));
  assert.ok(result.evidence.qual?.includes("Educational Qualification"));
});

test("eligibility extraction leaves absent fields null and does not invent values", async () => {
  const { extractRecruitmentEligibility } = await import("./recruitment-eligibility-extraction.ts");
  const result = extractRecruitmentEligibility("Official recruitment notice. Application schedule will be announced later.");
  assert.deepEqual(result, { age: null, fee: null, qual: null, evidence: { age: null, fee: null, qual: null } });
});


test("notice metadata extraction captures explicit notice number, issue date and state", () => {
  
  const result = extractRecruitmentNoticeMetadata([
    "Advertisement No.: 12/2027",
    "Date of Issue: 02/01/2027",
    "State: Uttar Pradesh",
  ].join("\n"));
  assert.equal(result.noticeNumber, "12/2027");
  assert.equal(result.publishedAt, "02/01/2027");
  assert.equal(result.state, "Uttar Pradesh");
});

test("notice metadata remains null when source does not state values", () => {
  assert.deepEqual(extractRecruitmentNoticeMetadata("General recruitment information only."), {
    noticeNumber: null, publishedAt: null, state: null,
  });
});

test("recruitment persistence redacts common personal identifiers before storage", () => {
  const source = "Contact candidate@example.com; Aadhaar 1234 5678 9012; PAN ABCDE1234F; phone 9876543210. Date 01.02.2027.";
  const safe = redactRecruitmentPersonalData(source);
  assert.doesNotMatch(safe, /candidate@example\.com/i);
  assert.doesNotMatch(safe, /1234 5678 9012/);
  assert.doesNotMatch(safe, /ABCDE1234F/i);
  assert.doesNotMatch(safe, /9876543210/);
  assert.match(safe, /01\.02\.2027/);
});
