/**
 * Conservative personal-data minimisation for public recruitment notice text.
 * Extraction may use the original source in memory; persisted text, evidence snippets,
 * chunks and embeddings must use this redacted representation.
 */
export function redactRecruitmentPersonalData(input: string): string {
  if (typeof input !== "string" || !input) return "";
  let text = input.normalize("NFKC");
  // Email addresses.
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]");
  // Indian Aadhaar-like 12 digit identifiers (allow spaces/hyphens); do not redact dates.
  text = text.replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, "[REDACTED_ID]");
  // PAN-shaped identifiers.
  text = text.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[REDACTED_ID]");
  // Indian mobile numbers, optionally with +91 / 0 prefix. Deliberately require 10 digits.
  text = text.replace(/(?<!\d)(?:(?:\+91|0091|0)[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g, "[REDACTED_PHONE]");
  return text;
}
