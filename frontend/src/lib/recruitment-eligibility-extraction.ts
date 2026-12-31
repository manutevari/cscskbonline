export type RecruitmentEligibility = {
  age: string | null;
  fee: string | null;
  qual: string | null;
  evidence: {
    age: string | null;
    fee: string | null;
    qual: string | null;
  };
};

function normalizeText(value: string): string {
  return value.normalize("NFKC").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\r/g, "\n");
}

function extractAfterLabels(text: string, labels: RegExp[], maxLength = 500): { value: string; evidence: string } | null {
  const lines = normalizeText(text).split(/\n+/).map(line => line.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    for (const label of labels) {
      const match = lines[i].match(label);
      if (!match || match.index === undefined) continue;
      const sameLine = lines[i].slice(match.index + match[0].length).replace(/^\s*[:：–—-]?\s*/, "");
      const following = lines.slice(i + 1, Math.min(lines.length, i + 4)).join(" ");
      const candidate = [sameLine, following].filter(Boolean).join(" ").trim();
      if (!candidate) continue;
      const value = candidate.slice(0, maxLength).replace(/\s+/g, " ").trim();
      return { value, evidence: lines.slice(i, Math.min(lines.length, i + 3)).join(" ").slice(0, 700) };
    }
  }
  return null;
}

/** Extracts only verbatim, label-anchored eligibility details; no inferred defaults. */
export function extractRecruitmentEligibility(sourceText: string): RecruitmentEligibility {
  const age = extractAfterLabels(sourceText, [
    /(?:age\s*limit|age\s*as\s*on|maximum\s*age|minimum\s*age|आयु\s*सीमा|अधिकतम\s*आयु|न्यूनतम\s*आयु)\b?/i,
  ], 240);
  const fee = extractAfterLabels(sourceText, [
    /(?:application\s*fee|examination\s*fee|exam\s*fee|fee\s*details|आवेदन\s*शुल्क|परीक्षा\s*शुल्क|आवेदन\s*फीस)/i,
  ], 300);
  const qual = extractAfterLabels(sourceText, [
    /(?:educational\s*qualification|essential\s*qualification|minimum\s*qualification|qualification\s*required|शैक्षिक\s*योग्यता|न्यूनतम\s*योग्यता|आवश्यक\s*योग्यता)/i,
  ], 500);
  return {
    age: age?.value || null,
    fee: fee?.value || null,
    qual: qual?.value || null,
    evidence: { age: age?.evidence || null, fee: fee?.evidence || null, qual: qual?.evidence || null },
  };
}
