import { Annotation, Send, StateGraph, START, END } from "@langchain/langgraph";
import { randomUUID } from "node:crypto";
import { RECRUITMENT_ENGINES, type RecruitmentEngine } from "@/lib/recruitment-engines";
import { chunkNotice, type NoticeChunk } from "@/lib/recruitment-rag";
import { getTavilyApiKey } from "@/lib/tavily-config";

export type NoticeEvidence = {
  engineKey: string; examName: string; title: string; url: string; domain: string;
  text: string; chunks: NoticeChunk[]; retrievedAt: string; dates: Record<string, string | null>;
  status: "discovery_lead" | "pending_review"; sourceScore: number | null;
};
type EngineResult = { engineKey: string; notices: NoticeEvidence[]; error?: string };
type RecruitmentState = {
  runId: string; engine?: RecruitmentEngine; engineResults: EngineResult[];
  notices: NoticeEvidence[]; pendingReview: NoticeEvidence[]; errors: string[];
  completedAt?: string;
};
const State = Annotation.Root({
  runId: Annotation<string>,
  engine: Annotation<RecruitmentEngine | undefined>,
  engineResults: Annotation<EngineResult[]>({ reducer: (a,b) => a.concat(b), default: () => [] }),
  notices: Annotation<NoticeEvidence[]>({ reducer: (a,b) => a.concat(b), default: () => [] }),
  pendingReview: Annotation<NoticeEvidence[]>({ reducer: (a,b) => a.concat(b), default: () => [] }),
  errors: Annotation<string[]>({ reducer: (a,b) => a.concat(b), default: () => [] }),
  completedAt: Annotation<string | undefined>,
});

const DATE = "(?:\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}|\\d{1,2}\\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+\\d{4})";
function labeledDate(text: string, labels: string[]): string | null {
  for (const label of labels) {
    const match = text.match(new RegExp(label + "[^\\n.]{0,180}?(" + DATE + ")", "i"));
    if (match?.[1]) return match[1].trim();
  }
  return null;
}
function extractFields(text: string) {
  return {
    formStartDate: labeledDate(text, ["application start date","online application starts","registration starts","आवेदन प्रारम्भ","आवेदन प्रारंभ"]),
    lastDate: labeledDate(text, ["last date for submission","last date to apply","closing date","अंतिम तिथि"]),
    correctionDate: labeledDate(text, ["correction window","correction date","edit window","संशोधन की तिथि"]),
    examDate: labeledDate(text, ["date of examination","examination date","exam date","परीक्षा की तिथि"]),
    admitCardDate: labeledDate(text, ["admit card date","admit card will be available","hall ticket"]),
    resultDate: labeledDate(text, ["result date","result declaration","परिणाम तिथि"]),
  };
}
function allowed(url: string, domains: string[]) {
  try { const host = new URL(url).hostname.toLowerCase(); return domains.some(d => host === d || host.endsWith("." + d)); }
  catch { return false; }
}
async function tavily(path: string, body: Record<string, unknown>) {
  const key = getTavilyApiKey();
  if (!key) throw new Error("Tavily API key is not configured.");
  const response = await fetch("https://api.tavily.com/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, api_key: key }), cache: "no-store",
    signal: AbortSignal.timeout(path === "extract" ? 35_000 : 25_000),
  });
  if (!response.ok) throw new Error("Tavily " + path + " returned HTTP " + response.status);
  return response.json();
}
async function discoverEngine(engine: RecruitmentEngine): Promise<EngineResult> {
  try {
    const found = await tavily("search", {
      query: engine.discoveryQuery, search_depth: "advanced", max_results: 6,
      include_domains: engine.officialDomains, include_raw_content: false,
    });
    const results = (found.results || []).filter((r: any) => typeof r.url === "string" && allowed(r.url, engine.officialDomains));
    const unique = [...new Map(results.map((r: any) => [r.url, r])).values()].slice(0, 5) as any[];
    if (!unique.length) return { engineKey: engine.key, notices: [] };
    let extracted: any[] = [];
    try {
      const data = await tavily("extract", { urls: unique.map(r => r.url), extract_depth: "advanced", format: "markdown" });
      extracted = data.results || [];
    } catch { /* Search snippets remain discovery leads, never verified evidence. */ }
    const byUrl = new Map(extracted.map(r => [r.url, r.raw_content || ""]));
    const now = new Date().toISOString();
    const notices = unique.map(result => {
      const body = String(byUrl.get(result.url) || result.content || "").slice(0, 60_000);
      const chunks = chunkNotice(body, {
        noticeId: result.url, engineKey: engine.key, title: result.title || engine.label,
        sourceUrl: result.url, sourceDomain: new URL(result.url).hostname, retrievedAt: now,
      });
      return {
        engineKey: engine.key, examName: engine.label, title: result.title || engine.label,
        url: result.url, domain: new URL(result.url).hostname, text: body.slice(0, 12_000),
        chunks, retrievedAt: now, dates: extractFields(body),
        status: "discovery_lead" as const, sourceScore: typeof result.score === "number" ? result.score : null,
      };
    });
    return { engineKey: engine.key, notices };
  } catch (error) {
    return { engineKey: engine.key, notices: [], error: error instanceof Error ? error.message : "Discovery failed" };
  }
}

const graph = new StateGraph(State)
  .addNode("initialize", async (state) => ({ runId: state.runId || randomUUID() }))
  .addNode("run_engine", async (state) => {
    if (!state.engine) return { errors: ["Engine dispatch missing engine configuration."] };
    const result = await discoverEngine(state.engine);
    return {
      engineResults: [result], notices: result.notices,
      pendingReview: result.notices.map(n => ({ ...n, status: "pending_review" as const })),
      errors: result.error ? [state.engine.key + ": " + result.error] : [],
    };
  })
  .addNode("post_create_prepare", async (state) => ({
    completedAt: new Date().toISOString(),
    // Post Create is deliberately a review queue until the real Supabase schema is verified.
    pendingReview: state.notices.filter(n => n.status === "discovery_lead").map(n => ({ ...n, status: "pending_review" as const })),
  }))
  .addEdge(START, "initialize")
  .addConditionalEdges("initialize", (state) =>
    RECRUITMENT_ENGINES.map(engine => new Send("run_engine", { runId: state.runId, engine, engineResults: [], notices: [], pendingReview: [], errors: [] })),
  )
  .addEdge("run_engine", "post_create_prepare")
  .addEdge("post_create_prepare", END);

export async function runRecruitmentGraph() {
  const compiled = graph.compile();
  return await compiled.invoke({
    runId: randomUUID(), engineResults: [], notices: [], pendingReview: [], errors: [],
  }, { recursionLimit: 100 });
}
