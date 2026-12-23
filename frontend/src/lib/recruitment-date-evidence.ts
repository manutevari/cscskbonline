/**
 * Recruitment notice date extraction with page-level provenance.
 *
 * Dates extracted from the same PDF are treated as document-verified only
 * when the source PDF is authenticated as an official notice. Extraction alone
 * never publishes a date. Keep the original excerpt and page number for audit.
 */

export type RecruitmentDateField =
  | "application_start"
  | "application_end"
  | "correction_window"
  | "exam_date"
  | "admit_card_date"
  | "result_date";

export type DateEvidence = {
  field: RecruitmentDateField;
  rawDateText: string;
  normalizedDate: string | null;
  pageNumber: number;
  excerpt: string;
  extractionStatus: "extracted" | "unparsed";
  verificationStatus: "document_verified" | "source_authentication_pending";
};

const HINDI_DIGITS: Record<string, string> = {
  "०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9",
};

const MONTHS: Record<string, number> = {
  jan:1, january:1, जनवरी:1, feb:2, february:2, फरवरी:2, mar:3, march:3, मार्च:3,
  apr:4, april:4, अप्रैल:4, may:5, मई:5, jun:6, june:6, जून:6, jul:7, july:7, जुलाई:7,
  aug:8, august:8, अगस्त:8, sep:9, september:9, सितंबर:9, सितम्बर:9,
  oct:10, october:10, अक्टूबर:10, nov:11, november:11, नवंबर:11, नवम्बर:11,
  dec:12, december:12, दिसंबर:12, दिसम्बर:12,
};

const LABELS: Array<[RecruitmentDateField, RegExp]> = [
  ["application_start", /आवेदन\s*(?:प्रारम्भ|प्रारंभ|शुरू)|application\s*(?:start|opening)|registration\s*(?:start|opens)/i],
  ["application_end", /अंतिम\s*तिथि|आवेदन\s*(?:की\s*)?अंतिम|last\s*date|closing\s*date|last\s*date\s*to\s*apply/i],
  ["correction_window", /संशोधन\s*(?:की\s*)?तिथि|correction\s*(?:window|date)|edit\s*window/i],
  ["exam_date", /परीक्षा\s*(?:की\s*)?(?:तिथि|दिनांक)|date\s*of\s*(?:the\s*)?examination|exam\s*date|examination\s*date/i],
  ["admit_card_date", /प्रवेश\s*पत्र|एडमिट\s*कार्ड|admit\s*card|hall\s*ticket/i],
  ["result_date", /परिणाम\s*(?:तिथि|दिनांक)|result\s*(?:date|declaration)/i],
];

function normalizeDigits(value: string): string {
  return value.replace(/[०-९]/g, (digit) => HINDI_DIGITS[digit] ?? digit).trim();
}

export function normalizeRecruitmentDate(raw: string): string | null {
  const text = normalizeDigits(raw).replace(/[،,]/g, " ").replace(/\s+/g, " ").trim();
  let year: number, month: number, day: number;
  const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const numeric = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  const named = text.match(/^(\d{1,2})\s+([\p{L}]+)\s+(\d{4})$/u);
  if (iso) { year = +iso[1]; month = +iso[2]; day = +iso[3]; }
  else if (numeric) { day = +numeric[1]; month = +numeric[2]; year = +numeric[3]; if (year < 100) year += year < 50 ? 2000 : 1900; }
  else if (named) {
    day = +named[1]; year = +named[3];
    month = MONTHS[named[2].toLowerCase()] ?? 0;
  } else return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!month || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * Extract field candidates page-by-page. Each match retains its source page and
 * surrounding excerpt. Multiple candidates for a field are preserved so that
 * corrigenda/conflicts are not silently collapsed to one date.
 */
export function extractDateEvidenceFromPages(
  pages: Array<{ pageNumber: number; text: string }>,
  sourceAuthenticated: boolean,
): DateEvidence[] {
  const evidence: DateEvidence[] = [];
  const datePattern = /(?:\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|\d{4}[/.\-]\d{1,2}[/.\-]\d{1,2}|\d{1,2}\s+[\p{L}]+\s+\d{4})/gu;
  for (const page of pages) {
    const text = normalizeDigits(page.text);
    for (const [field, labelPattern] of LABELS) {
      for (const labelMatch of text.matchAll(new RegExp(labelPattern.source, labelPattern.flags.includes("g") ? labelPattern.flags : labelPattern.flags + "g"))) {
        const start = labelMatch.index ?? 0;
        const window = text.slice(start, Math.min(text.length, start + 320));
        const dateMatch = datePattern.exec(window);
        datePattern.lastIndex = 0;
        if (!dateMatch) continue;
        const rawDateText = dateMatch[0].trim();
        const excerpt = window.slice(0, Math.min(window.length, Math.max(160, dateMatch.index + rawDateText.length))).trim();
        const normalizedDate = normalizeRecruitmentDate(rawDateText);
        evidence.push({
          field, rawDateText, normalizedDate, pageNumber: page.pageNumber, excerpt,
          extractionStatus: normalizedDate ? "extracted" : "unparsed",
          verificationStatus: sourceAuthenticated ? "document_verified" : "source_authentication_pending",
        });
      }
    }
  }
  return evidence;
}
