/**
 * Deterministic recruitment identity resolution.
 *
 * This module intentionally avoids fuzzy matching. Unclear identity is sent
 * to review rather than silently attaching a notice to the wrong recruitment.
 */
export type RecruitmentIdentityOutcome = "MATCHED" | "NEW_CANDIDATE" | "AMBIGUOUS";

export type RecruitmentIdentity = {
  id: string;
  authority: string;
  recruitmentNumber: string;
  year: number;
  /** Optional post/department discriminator when one notice number covers multiple tracks. */
  disambiguator?: string | null;
  aliases?: string[];
};

export type RecruitmentIdentityInput = {
  authority: string;
  title: string;
  recruitmentNumber?: string | null;
  year?: number | null;
  disambiguator?: string | null;
};

export type RecruitmentIdentityResolution = {
  outcome: RecruitmentIdentityOutcome;
  identityKey: string | null;
  matchedIdentity: RecruitmentIdentity | null;
  candidate: Omit<RecruitmentIdentity, "id"> | null;
  reason: string;
};

function normalizeAuthority(value: string): string {
  return value.normalize("NFKC").trim().toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function normalizeNumber(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return digits.padStart(2, "0");
}

function normalizeDisambiguator(value?: string | null): string | null {
  const normalized = value?.normalize("NFKC").trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return normalized || null;
}

function extractCen(title: string): { number: string; year: number } | null {
  const pattern = /(?:\bCEN\b|CENTRALIZED\s+EMPLOYMENT\s+NOTICE)\s*(?:NO\.?\s*)?([0-9]{1,3})\s*[\/-]\s*(20[0-9]{2})/i;
  const match = title.normalize("NFKC").match(pattern);
  if (!match) return null;
  return { number: normalizeNumber(match[1])!, year: Number(match[2]) };
}

function makeKey(authority: string, number: string, year: number, disambiguator?: string | null): string {
  const base = [normalizeAuthority(authority), normalizeNumber(number), String(year)].join("|");
  const suffix = normalizeDisambiguator(disambiguator);
  return suffix ? base + "|" + suffix : base;
}

export function resolveRecruitmentIdentity(
  input: RecruitmentIdentityInput,
  existing: RecruitmentIdentity[],
): RecruitmentIdentityResolution {
  const parsedCen = extractCen(input.title);
  const number = normalizeNumber(input.recruitmentNumber ?? parsedCen?.number ?? "");
  const year = input.year ?? parsedCen?.year ?? null;
  const authority = normalizeAuthority(input.authority);
  const disambiguator = normalizeDisambiguator(input.disambiguator);

  if (!authority || !number || !year || !Number.isInteger(year) || year < 2000 || year > 2099) {
    return {
      outcome: "AMBIGUOUS",
      identityKey: null,
      matchedIdentity: null,
      candidate: null,
      reason: "Authority, recruitment number, and a valid four-digit year are required for deterministic identity.",
    };
  }

  const identityKey = makeKey(authority, number, year, disambiguator);
  const sameBase = existing.filter((item) =>
    makeKey(item.authority, item.recruitmentNumber, item.year) === makeKey(authority, number, year),
  );

  if (disambiguator) {
    const exact = sameBase.filter((item) =>
      normalizeDisambiguator(item.disambiguator) === disambiguator,
    );
    if (exact.length === 1) {
      return { outcome: "MATCHED", identityKey, matchedIdentity: exact[0], candidate: null,
        reason: "Exact authority, recruitment number, year, and disambiguator match." };
    }
    if (exact.length > 1) {
      return { outcome: "AMBIGUOUS", identityKey, matchedIdentity: null, candidate: null,
        reason: "Multiple existing identities share the same deterministic key." };
    }
  } else {
    if (sameBase.length === 1 && !sameBase[0].disambiguator) {
      return { outcome: "MATCHED", identityKey, matchedIdentity: sameBase[0], candidate: null,
        reason: "Exact authority, recruitment number, and year match." };
    }
    if (sameBase.length > 0) {
      return { outcome: "AMBIGUOUS", identityKey, matchedIdentity: null, candidate: null,
        reason: "Multiple tracks or disambiguators exist for this recruitment number; human review is required." };
    }
  }

  return {
    outcome: "NEW_CANDIDATE",
    identityKey,
    matchedIdentity: null,
    candidate: {
      authority,
      recruitmentNumber: number,
      year,
      disambiguator,
      aliases: [input.title.trim()],
    },
    reason: "No existing deterministic identity matched; create a candidate pending persistence policy.",
  };
}

export function buildRecruitmentIdentityKey(identity: Omit<RecruitmentIdentity, "id">): string {
  return makeKey(identity.authority, identity.recruitmentNumber, identity.year, identity.disambiguator);
}
