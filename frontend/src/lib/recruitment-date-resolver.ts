/**
 * Field-level recruitment date adjudication.
 *
 * A numeric score is a review aid, not proof. A date is Verified only when
 * an explicit, applicable, non-superseded official notice supports it and
 * no competing active official evidence gives a different date.
 */

export const RECRUITMENT_DATE_FIELDS = [
  "formStartDate",
  "lastDate",
  "correctionDate",
  "examDate",
  "admitCardDate",
  "resultDate",
] as const;

export type RecruitmentDateField = (typeof RECRUITMENT_DATE_FIELDS)[number];
export type DateFieldStatus = "verified" | "expected" | "not_announced" | "review";

export type DateEvidence = {
  evidenceId: string;
  field: RecruitmentDateField;
  date: string; // ISO YYYY-MM-DD only
  url: string;
  publishedAt: string;
  sourceType: "official_notice" | "official_corrigendum" | "official_calendar" | "secondary" | "other";
  allowedOfficialDomains: string[];
  explicitDate: boolean;
  applicableToRecruitment: boolean;
  /** IDs of earlier evidence records explicitly superseded by this notice. */
  supersedes?: string[];
};

export type ExpectedDate = {
  date: string;
  rationale: string;
  basis: "historical_pattern" | "published_tentative_schedule" | "other";
};

export type ResolvedDateField = {
  field: RecruitmentDateField;
  status: DateFieldStatus;
  date: string | null;
  confidence: number;
  evidenceIds: string[];
  evidenceUrls: string[];
  reason: string;
};

const OFFICIAL_TYPES = new Set<DateEvidence["sourceType"]>([
  "official_notice",
  "official_corrigendum",
  "official_calendar",
]);

function validIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isOfficialEvidence(item: DateEvidence): boolean {
  if (!OFFICIAL_TYPES.has(item.sourceType) || !item.allowedOfficialDomains.length) return false;
  try {
    const host = new URL(item.url).hostname.toLowerCase();
    return item.allowedOfficialDomains.some((domain) => {
      const normalized = domain.toLowerCase().replace(/^\.+|\.+$/g, "");
      return host === normalized || host.endsWith("." + normalized);
    });
  } catch {
    return false;
  }
}

/** Explainable 0–100 evidence quality score; never sufficient by itself to verify. */
export function scoreDateEvidence(item: DateEvidence): number {
  let score = 0;
  if (isOfficialEvidence(item)) score += 35;
  if (item.explicitDate && validIsoDate(item.date)) score += 25;
  if (item.applicableToRecruitment) score += 20;
  if (validIsoDate(item.publishedAt.slice(0, 10))) score += 10;
  if (item.url.startsWith("https://")) score += 10;
  return score;
}

function removeSuperseded(items: DateEvidence[]): DateEvidence[] {
  // Only an applicable official notice/corrigendum/calendar may supersede
  // earlier evidence. A secondary link must never erase official evidence.
  const supersededIds = new Set(
    items
      .filter((item) => isOfficialEvidence(item) && item.applicableToRecruitment)
      .flatMap((item) => item.supersedes ?? []),
  );
  return items.filter((item) => !supersededIds.has(item.evidenceId));
}

export function resolveRecruitmentDateField(
  field: RecruitmentDateField,
  allEvidence: DateEvidence[],
  expected?: ExpectedDate | null,
): ResolvedDateField {
  const relevant = allEvidence.filter((item) => item.field === field);
  const active = removeSuperseded(relevant);
  const official = active.filter(
    (item) =>
      isOfficialEvidence(item) &&
      item.explicitDate &&
      item.applicableToRecruitment &&
      validIsoDate(item.date),
  );

  const dates = [...new Set(official.map((item) => item.date))];
  if (dates.length > 1) {
    return {
      field,
      status: "review",
      date: null,
      confidence: Math.min(...official.map(scoreDateEvidence)),
      evidenceIds: official.map((item) => item.evidenceId),
      evidenceUrls: official.map((item) => item.url),
      reason: "Conflicting active official evidence gives different dates; human review is required.",
    };
  }

  if (dates.length === 1) {
    const supporting = official.filter((item) => item.date === dates[0]);
    const confidence = Math.min(...supporting.map(scoreDateEvidence));
    if (confidence >= 90) {
      return {
        field,
        status: "verified",
        date: dates[0],
        confidence,
        evidenceIds: supporting.map((item) => item.evidenceId),
        evidenceUrls: supporting.map((item) => item.url),
        reason: "One unambiguous date is explicitly stated in applicable, active official evidence.",
      };
    }
    return {
      field,
      status: "review",
      date: null,
      confidence,
      evidenceIds: supporting.map((item) => item.evidenceId),
      evidenceUrls: supporting.map((item) => item.url),
      reason: "Official evidence exists, but it does not meet the verification quality gate.",
    };
  }

  if (expected && validIsoDate(expected.date) && expected.rationale.trim()) {
    return {
      field,
      status: "expected",
      date: expected.date,
      confidence: 0,
      evidenceIds: [],
      evidenceUrls: [],
      reason: "Non-official estimate only: " + expected.rationale.trim(),
    };
  }

  return {
    field,
    status: "not_announced",
    date: null,
    confidence: 0,
    evidenceIds: [],
    evidenceUrls: [],
    reason: "No reliable, applicable official date or defensible estimate is available.",
  };
}

export function resolveAllRecruitmentDates(
  evidence: DateEvidence[],
  expected: Partial<Record<RecruitmentDateField, ExpectedDate>> = {},
): Record<RecruitmentDateField, ResolvedDateField> {
  return Object.fromEntries(
    RECRUITMENT_DATE_FIELDS.map((field) => [
      field,
      resolveRecruitmentDateField(field, evidence, expected[field]),
    ]),
  ) as Record<RecruitmentDateField, ResolvedDateField>;
}
