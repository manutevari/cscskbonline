import assert from "node:assert/strict";
import testCase from "node:test";
import { validateRecruitmentPdfMetadata } from "./recruitment-pdf-ingestion";

testCase("accepts valid HTTPS recruitment metadata", () => {
  const result = validateRecruitmentPdfMetadata({
    noticeId: "notice-1",
    engineKey: "ssc-cgl",
    title: "SSC CGL notification",
    sourceUrl: "https://ssc.gov.in/notice.pdf",
  });
  assert.equal(result.engineKey, "ssc-cgl");
  assert.equal(result.sourceUrl, "https://ssc.gov.in/notice.pdf");
  assert.ok(result.retrievedAt === undefined);
});

testCase("rejects non-object metadata", () => {
  assert.throws(() => validateRecruitmentPdfMetadata(null), /must be an object/);
});

testCase("rejects missing required metadata", () => {
  assert.throws(() => validateRecruitmentPdfMetadata({
    noticeId: "notice-1",
    engineKey: "ssc-cgl",
    title: "",
    sourceUrl: "https://ssc.gov.in/notice.pdf",
  }), /title/);
});

testCase("rejects non-HTTPS source URLs", () => {
  assert.throws(() => validateRecruitmentPdfMetadata({
    noticeId: "notice-1",
    engineKey: "ssc-cgl",
    title: "SSC CGL notification",
    sourceUrl: "http://ssc.gov.in/notice.pdf",
  }), /HTTPS/);
});

testCase("rejects invalid retrievedAt values", () => {
  assert.throws(() => validateRecruitmentPdfMetadata({
    noticeId: "notice-1",
    engineKey: "ssc-cgl",
    title: "SSC CGL notification",
    sourceUrl: "https://ssc.gov.in/notice.pdf",
    retrievedAt: "not-a-date",
  }), /date-time/);
});
