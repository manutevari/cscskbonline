import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveRecruitmentIdentity,
  type RecruitmentIdentity,
} from "./recruitment-identity-resolver.ts";
import {
  isUrlAllowedBySource,
  isRedirectAllowed,
  validateSourceRegistryEntry,
  type SourceRegistryEntry,
} from "./recruitment-source-registry.ts";

const empty: RecruitmentIdentity[] = [];
const aliases = [
  "CEN 01/2026",
  "CEN No.1/2026",
  "Centralized Employment Notice 01/2026",
];

test("CEN aliases resolve to the same deterministic identity key", () => {
  const results = aliases.map((title) =>
    resolveRecruitmentIdentity({ authority: "RRB", title }, empty),
  );
  assert.deepEqual(results.map((item) => item.identityKey), [
    "RRB|01|2026", "RRB|01|2026", "RRB|01|2026",
  ]);
  assert.ok(results.every((item) => item.outcome === "NEW_CANDIDATE"));
});

test("same CEN number in different years does not match", () => {
  const existing: RecruitmentIdentity[] = [{
    id: "r-2025", authority: "RRB", recruitmentNumber: "01", year: 2025,
  }];
  const result = resolveRecruitmentIdentity({ authority: "RRB", title: "CEN 01/2026" }, existing);
  assert.equal(result.outcome, "NEW_CANDIDATE");
  assert.equal(result.identityKey, "RRB|01|2026");
});

test("different authorities do not collide", () => {
  const existing: RecruitmentIdentity[] = [{
    id: "r-1", authority: "RRB", recruitmentNumber: "01", year: 2026,
  }];
  const result = resolveRecruitmentIdentity({ authority: "SSC", title: "CEN 01/2026" }, existing);
  assert.equal(result.outcome, "NEW_CANDIDATE");
  assert.equal(result.identityKey, "SSC|01|2026");
});

test("an exact existing identity is matched", () => {
  const existing: RecruitmentIdentity[] = [{
    id: "rrb-cen-01-2026", authority: "RRB", recruitmentNumber: "01", year: 2026,
  }];
  const result = resolveRecruitmentIdentity({ authority: "RRB", title: "CEN No.1/2026" }, existing);
  assert.equal(result.outcome, "MATCHED");
  assert.equal(result.matchedIdentity?.id, "rrb-cen-01-2026");
});

test("multiple tracks without a disambiguator require review", () => {
  const existing: RecruitmentIdentity[] = [
    { id: "a", authority: "RRB", recruitmentNumber: "01", year: 2026, disambiguator: "technician" },
    { id: "b", authority: "RRB", recruitmentNumber: "01", year: 2026, disambiguator: "alp" },
  ];
  const result = resolveRecruitmentIdentity({ authority: "RRB", title: "CEN 01/2026" }, existing);
  assert.equal(result.outcome, "AMBIGUOUS");
});

const source: SourceRegistryEntry = {
  id: "ssc-notice",
  authority: "SSC",
  domain: "ssc.gov.in",
  tier: "A",
  isOfficial: true,
  crawlFrequencyMinutes: 30,
  isActive: true,
  allowedPaths: ["/notice", "/downloads"],
  redirectPolicy: "registered-hosts-only",
  allowedRedirectHosts: ["ssc.gov.in", "ssc.nic.in"],
};

test("source registry validates a constrained official source", () => {
  assert.equal(validateSourceRegistryEntry(source).valid, true);
});

test("source path allowlist blocks unrelated paths and lookalike hosts", () => {
  assert.equal(isUrlAllowedBySource("https://ssc.gov.in/notice/123.pdf", source), true);
  assert.equal(isUrlAllowedBySource("https://ssc.gov.in/admin/123", source), false);
  assert.equal(isUrlAllowedBySource("https://ssc.gov.in.attacker.example/notice/123", source), false);
  assert.equal(isUrlAllowedBySource("http://ssc.gov.in/notice/123", source), false);
});

test("registered redirect hosts are explicitly constrained", () => {
  assert.equal(isRedirectAllowed("https://ssc.gov.in/notice", "https://ssc.nic.in/file.pdf", source), true);
  assert.equal(isRedirectAllowed("https://ssc.gov.in/notice", "https://attacker.example/file.pdf", source), false);
});

test("third-party tier cannot be marked official", () => {
  const invalid = { ...source, tier: "E" as const };
  assert.equal(validateSourceRegistryEntry(invalid).valid, false);
});
