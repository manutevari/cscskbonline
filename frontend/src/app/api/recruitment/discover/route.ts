import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OFFICIAL_DOMAINS = [
  "ssc.gov.in", "uppsc.up.nic.in", "uppsc.up.gov.in", "upsssc.gov.in",
  "uppbpb.gov.in", "rrbapply.gov.in", "rrbcdg.gov.in", "upessc.up.gov.in",
  "apply.upessc.org", "nta.ac.in", "ctet.nic.in", "cbse.gov.in",
  "nielit.gov.in", "upsc.gov.in", "ibps.in", "sbi.co.in", "rbi.org.in"
];

const SEARCH_GROUPS = [
  { name: "Central recruitment", domains: ["ssc.gov.in", "rrbapply.gov.in", "rrbcdg.gov.in", "upsc.gov.in"], query: "latest official recruitment notification application dates vacancies exam schedule admit card result" },
  { name: "Uttar Pradesh recruitment", domains: ["uppsc.up.nic.in", "uppsc.up.gov.in", "upsssc.gov.in", "uppbpb.gov.in", "upessc.up.gov.in", "apply.upessc.org"], query: "latest UP government recruitment advertisement notification online application start last date correction date exam date" },
  { name: "Teaching and entrance examinations", domains: ["upessc.up.gov.in", "apply.upessc.org", "ctet.nic.in", "nta.ac.in", "cbse.gov.in"], query: "latest teacher recruitment TET entrance examination official notification application dates admit card result" },
  { name: "Banking and other examinations", domains: ["ibps.in", "sbi.co.in", "rbi.org.in", "nielit.gov.in"], query: "latest official recruitment notification application start date last date correction window exam date" }
];

type TavilyResult = { title?: string; url?: string; content?: string; score?: number };
type ExtractedDates = {
  formStartDate: string | null;
  lastDate: string | null;
  correctionDate: string | null;
  examDate: string | null;
  admitCardDate: string | null;
  resultDate: string | null;
};

const DATE_PATTERN = "(?:\\\\d{1,2}[./-]\\\\d{1,2}[./-]\\\\d{2,4}|\\\\d{1,2}\\\\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\\\s+\\\\d{4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\\\s+\\\\d{1,2},?\\\\s+\\\\d{4})";

function isOfficialUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}

function findLabeledDate(text: string, labels: string[]): string | null {
  for (const label of labels) {
    const expression = new RegExp(label + "[^.\\\\n]{0,160}?(" + DATE_PATTERN + ")(?!\\\\d)", "i");
    const match = text.match(expression);
    if (match?.[1]) return match[1].replace(/\\\\s+/g, " ").trim();
  }
  return null;
}

function extractDates(text: string): ExtractedDates {
  const normalized = text.replace(/\\r/g, " ").replace(/[ \\t]+/g, " ");
  return {
    formStartDate: findLabeledDate(normalized, [
      "application\\\\s+(?:process\\\\s+)?start(?:s|ing)?\\\\s+date",
      "online\\\\s+application\\\\s+(?:starts|start|begin)",
      "registration\\\\s+(?:starts|start|begin)",
      "आवेदन\\\\s*(?:प्रारम्भ|प्रारंभ|शुरू)\\\\s*(?:होने\\\\s*की\\\\s*तिथि)?",
      "ऑनलाइन\\\\s*आवेदन\\\\s*(?:प्रारम्भ|प्रारंभ)"
    ]),
    lastDate: findLabeledDate(normalized, [
      "last\\\\s+date\\\\s+(?:for\\\\s+)?(?:submission|application|registration)",
      "last\\\\s+date\\\\s+to\\\\s+apply",
      "closing\\\\s+date",
      "आवेदन\\\\s*(?:करने\\\\s*की\\\\s*)?अंतिम\\\\s*तिथि",
      "अंतिम\\\\s*तिथि"
    ]),
    correctionDate: findLabeledDate(normalized, [
      "correction\\\\s+(?:window|date|period|facility)",
      "edit\\\\s+window",
      "application\\\\s+correction",
      "संशोधन\\\\s*(?:की\\\\s*)?(?:अंतिम\\\\s*)?तिथि",
      "सुधार\\\\s*(?:की\\\\s*)?अंतिम\\\\s*तिथि"
    ]),
    examDate: findLabeledDate(normalized, [
      "date\\\\s+of\\\\s+examination",
      "exam(?:ination)?\\\\s+date",
      "written\\\\s+exam(?:ination)?",
      "परीक्षा\\\\s*(?:की\\\\s*)?तिथि",
      "लिखित\\\\s*परीक्षा"
    ]),
    admitCardDate: findLabeledDate(normalized, [
      "admit\\\\s+card\\\\s+(?:date|will\\\\s+be\\\\s+available|release)",
      "hall\\\\s+ticket\\\\s+(?:date|release)",
      "प्रवेश\\\\s*पत्र\\\\s*(?:जारी\\\\s*होने\\\\s*की\\\\s*)?तिथि"
    ]),
    resultDate: findLabeledDate(normalized, [
      "result\\\\s+(?:date|will\\\\s+be\\\\s+declared|declaration)",
      "परिणाम\\\\s*(?:घोषित\\\\s*होने\\\\s*की\\\\s*)?तिथि"
    ])
  };
}

function noticeKind(title: string): string {
  if (/admit.?card|hall.?ticket|प्रवेश पत्र/i.test(title)) return "Admit Card";
  if (/result|परिणाम/i.test(title)) return "Result";
  if (/answer.?key|उत्तर कुंजी/i.test(title)) return "Answer Key";
  if (/exam|schedule|calendar|परीक्षा/i.test(title)) return "Exam Notice";
  return "Recruitment";
}

let lastRequestAt = 0;

export async function POST() {
  const apiKey = process.env.TAVILY_API_KEY || process.env.tavily_key;
  if (!apiKey) {
    return NextResponse.json({ error: "Tavily API key is not configured for this deployment.", setupRequired: true }, { status: 503 });
  }
  if (Date.now() - lastRequestAt < 30_000) {
    return NextResponse.json({ error: "Please wait 30 seconds before running discovery again." }, { status: 429 });
  }
  lastRequestAt = Date.now();

  try {
    const searches = await Promise.all(SEARCH_GROUPS.map(async (group) => {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query: group.query,
          search_depth: "basic",
          max_results: 8,
          include_domains: group.domains,
          include_raw_content: false
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(25_000)
      });
      if (!response.ok) throw new Error("Tavily search returned HTTP " + response.status);
      const data = await response.json();
      return { group: group.name, results: (data.results || []) as TavilyResult[] };
    }));

    const unique = new Map<string, { result: TavilyResult; group: string }>();
    for (const search of searches) {
      for (const result of search.results) {
        if (result.url && isOfficialUrl(result.url) && !unique.has(result.url)) unique.set(result.url, { result, group: search.group });
      }
    }

    const candidates = Array.from(unique.values()).slice(0, 16);
    const extracted = new Map<string, string>();
    if (candidates.length) {
      const response = await fetch("https://api.tavily.com/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          urls: candidates.map((item) => item.result.url),
          extract_depth: "basic",
          format: "markdown"
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(35_000)
      });
      if (response.ok) {
        const data = await response.json();
        for (const item of (data.results || []) as Array<{ url?: string; raw_content?: string }>) {
          if (item.url && item.raw_content) extracted.set(item.url, item.raw_content.slice(0, 40_000));
        }
      }
    }

    const drafts = candidates.map(({ result, group }) => {
      const sourceText = extracted.get(result.url || "") || result.content || "";
      const dates = extractDates(sourceText);
      return {
        id: result.url,
        title: result.title || "Official notice",
        url: result.url,
        board: (() => { try { return new URL(result.url || "").hostname; } catch { return group; } })(),
        category: group,
        kind: noticeKind(result.title || ""),
        ...dates,
        extractedFields: Object.values(dates).filter(Boolean).length,
        score: result.score ?? null,
        sourceText: sourceText.slice(0, 1200),
        status: "Draft — official verification required",
        checkedAt: new Date().toISOString()
      };
    });

    return NextResponse.json({
      checkedAt: new Date().toISOString(),
      mode: "tavily-official-notice-discovery",
      status: "drafts-only",
      totalFound: drafts.length,
      drafts,
      disclaimer: "Only allowlisted official domains are included. Dates are extracted candidates, not confirmed facts. Verify the linked notification or PDF before publishing."
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown discovery error";
    return NextResponse.json({ error: "Recruitment discovery could not complete.", detail: message.slice(0, 240) }, { status: 502 });
  }
}
