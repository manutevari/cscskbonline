/** Pure rules for what the scanner saves and for dates in tables or long labels. */

const LISTING_TITLE = /^(?:home|recruitments?|notice boards?|content|examination circulars)\\s*\\||\\|\\s*(?:home|notice boards)\\b|— official portal$/i;
const LISTING_PATH = /^\\/?(?:(?:home|index|default)(?:\\.(?:html?|aspx?|php))?\\/?)?$/i;

export function isNonNotice(url: string, title: string): boolean {
  if (/writ petition/i.test(title)) return true;
  let parsed: URL;
  try { parsed = new URL(url); } catch { return true; }
  // A PDF is a document even when its title is poor.
  if (/\\.pdf$/i.test(parsed.pathname)) return false;
  return (LISTING_PATH.test(parsed.pathname) && !parsed.search) || LISTING_TITLE.test(title.trim());
}

const DATE = "(\\\\d{4}-\\\\d{1,2}-\\\\d{1,2}|\\\\d{1,2}[./-]\\\\d{1,2}[./-]\\\\d{4}|\\\\d{1,2}\\\\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\\\s+\\\\d{4})";
// Only label wording or table punctuation may sit between a label and its date.
const GAP = "[^0-9.।]{0,100}?";

function find(text: string, pattern: string): RegExpMatchArray | null {
  return text.match(new RegExp(pattern, "i"));
}

export function extractTableDates(raw: string): { formStartDate: string | null; lastDate: string | null } {
  const text = raw.replace(/[*#]+/g, " ").replace(/\\s+/g, " ");
  const range = find(text, "(?:online registration|submission of online applications?|online application)" + GAP + DATE + "\\\\s*(?:to|–|-)\\\\s*" + DATE);
  const last = find(text, "last date(?: and time)? (?:for|of) (?:online registration|(?:receipt|submission) of (?:the )?online)" + GAP + DATE);
  return {
    formStartDate: range?.[1] ?? null,
    lastDate: last?.[1] ?? range?.[2] ?? null,
  };
}
