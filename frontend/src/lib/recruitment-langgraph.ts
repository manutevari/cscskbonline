import { Annotation, Send, StateGraph, START, END } from "@langchain/langgraph";
import { randomUUID } from "node:crypto";
import { RECRUITMENT_ENGINES, type RecruitmentEngine } from "@/lib/recruitment-engines";
import { chunkNotice, type NoticeChunk } from "@/lib/recruitment-rag";

export type NoticeEvidence = {
  engineKey: string; examName: string; title: string; url: string; domain: string;
  text: string; chunks: NoticeChunk[]; retrievedAt: string; dates: Record<string, string | null>;
  status: "discovery_lead" | "pending_review"; sourceScore: number | null; signals?: string[];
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
const NOTICE_TERMS = /(recruit|advert|notification|notice|exam|answer.?key|objection|result|admit.?card|application|super.?tet|assistant.?teacher|भर्ती|विज्ञप्ति|परीक्षा|उत्तर.?कुंजी|आपत्ति|परिणाम)/i;
const SIGNALS = [
  ["answer_key", /answer\s*key|उत्तर\s*कुंजी/i],
  ["objection_window", /objection|challenge\s*window|प्रश्न.*आपत्ति|आपत्ति.*तिथि/i],
  ["result", /result|परिणाम/i],
  ["admit_card", /admit\s*card|hall\s*ticket|प्रवेश\s*पत्र/i],
  ["application", /application|registration|आवेदन/i],
  ["exam_schedule", /exam(ination)?\s*(date|schedule)|परीक्षा\s*(तिथि|कार्यक्रम)/i],
];
function classifySignals(text: string): string[] {
  return SIGNALS.filter(([,pattern]) => (pattern as RegExp).test(text)).map(([name]) => name as string);
}
function extractLinks(html: string, baseUrl: string): string[] {
  const links: string[] = [];
  const regex = /href\s*=\s*["']([^"'#]+)["']/gi;
  for (const match of html.matchAll(regex)) {
    try {
      const url = new URL(match[1], baseUrl);
      if (url.protocol === "https:" && NOTICE_TERMS.test(url.href) && /\.(pdf|html?|aspx?)(?:[?#]|$)/i.test(url.href)) links.push(url.href);
    } catch { /* Ignore malformed hrefs. */ }
  }
  for (const match of html.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)) { try { const url=new URL(match[1].trim(),baseUrl); if(url.protocol==="https:" && NOTICE_TERMS.test(url.href)) links.push(url.href); } catch { /* Ignore malformed sitemap locations. */ } }
  return [...new Set(links)];
}
async function fetchOfficial(url: string): Promise<{text:string; links:string[]}> {
  const response = await fetch(url, {
    headers: { "User-Agent": "CSCSKB-Official-Notice-Monitor/1.0 (+https://www.cscskb.online)", Accept: "text/html,application/pdf,application/xml,text/xml,*/*" },
    cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Official source returned HTTP " + response.status);
  const finalUrl = response.url || url;
  if (new URL(finalUrl).hostname.toLowerCase() !== new URL(url).hostname.toLowerCase()) throw new Error("Official source redirected outside the requested host.");
  const type = response.headers.get("content-type") || "";
  if (/pdf/i.test(type) || /\.pdf(?:$|[?#])/i.test(finalUrl)) return {text:"Official PDF notice is available at this URL. Review the original PDF for all dates, eligibility and conditions.",links:[]};
  const html = (await response.text()).slice(0, 1_500_000);
  const text = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/\s+/g," ").trim();
  return {text,links:extractLinks(html,finalUrl)};
}
async function tavilyDiscover(engine: RecruitmentEngine): Promise<{url:string;title:string;text:string;score:number|null}[]> {
  const apiKey = process.env.TAVILY_API_KEY || process.env.tavily_key;
  if (!apiKey) return [];
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey, query: engine.discoveryQuery, search_depth: "basic",
      max_results: 5, include_domains: engine.officialDomains, include_raw_content: false,
    }),
    cache: "no-store", signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error("Tavily search returned HTTP " + response.status);
  const data = await response.json();
  const results = (data.results || []).filter((item: any) => {
    if (typeof item.url !== "string") return false;
    try {
      const parsed = new URL(item.url);
      return parsed.protocol === "https:" && engine.officialDomains.some(domain =>
        parsed.hostname.toLowerCase() === domain || parsed.hostname.toLowerCase().endsWith("." + domain)
      );
    } catch { return false; }
  }).slice(0, 4);
  if (!results.length) return [];
  let extracted = new Map<string,string>();
  try {
    const extraction = await fetch("https://api.tavily.com/extract", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey, urls: results.map((item: any) => item.url), extract_depth: "basic", format: "markdown" }),
      cache: "no-store", signal: AbortSignal.timeout(30000),
    });
    if (extraction.ok) {
      const payload = await extraction.json();
      for (const item of (payload.results || []) as Array<{url?:string;raw_content?:string}>) {
        if (item.url && item.raw_content) extracted.set(item.url, item.raw_content.slice(0, 40000));
      }
    }
  } catch { /* Continue with search snippets if extraction is temporarily unavailable. */ }
  return results.map((item: any) => ({
    url: item.url, title: String(item.title || "Official recruitment notice").slice(0,240),
    text: extracted.get(item.url) || String(item.content || ""), score: typeof item.score === "number" ? item.score : null,
  })).filter((item: any) => item.text && NOTICE_TERMS.test(item.title + " " + item.url + " " + item.text.slice(0,10000)));
}

async function discoverEngine(engine: RecruitmentEngine): Promise<EngineResult> {
  const discovered: {url:string;title:string;text:string}[] = [];
  const failures: string[] = [];
  try {
    const searched = await tavilyDiscover(engine);
    for (const item of searched) {
      if (!discovered.some(existing => existing.url === item.url)) discovered.push(item);
    }
  } catch (error) {
    failures.push("Tavily: " + (error instanceof Error ? error.message : "search failed"));
  }
  for (const domain of engine.officialDomains.slice(0,2)) {
    const root = "https://" + domain + "/";
    const candidates = [root, "https://" + domain + "/sitemap.xml"];
    for (const url of candidates) {
      try {
        const page = await fetchOfficial(url);
        const relevant = page.text.slice(0, 12000);
        if (url === root && NOTICE_TERMS.test(relevant)) discovered.push({url,title:engine.label+" — official portal",text:relevant});
        for (const link of page.links.slice(0,12)) {
          const linkHost = new URL(link).hostname.toLowerCase();
          if (!engine.officialDomains.some(domain => linkHost === domain || linkHost.endsWith("." + domain))) continue;
          if (!discovered.some(item=>item.url===link)) discovered.push({url:link,title:link.split("/").pop()||engine.label,text:""});
        }
      } catch (error) {
        failures.push(domain+": "+(error instanceof Error?error.message:"fetch failed"));
      }
    }
  }
  const selected=discovered.slice(0,4);
  const now=new Date().toISOString();
  const notices:NoticeEvidence[]=[];
  for(const item of selected){
    let body=item.text;
    if(!body){
      try{
        const page=await fetchOfficial(item.url);
        body=page.text;
      }catch{continue;}
    }
    if(!body || !NOTICE_TERMS.test(item.title+" "+item.url+" "+body.slice(0,10000))) continue;
    const title=item.title.slice(0,240);
    const domain=new URL(item.url).hostname.toLowerCase();
    const chunks=chunkNotice(body,{noticeId:item.url,engineKey:engine.key,title,sourceUrl:item.url,sourceDomain:domain,retrievedAt:now});
    notices.push({
      engineKey:engine.key,examName:engine.label,title,url:item.url,domain,
      text:body.slice(0,12000),chunks,retrievedAt:now,dates:extractFields(body),
      status:"discovery_lead",sourceScore:typeof (item as any).score === "number" ? (item as any).score : null,signals:classifySignals(title+" "+body),
    });
  }
  return {engineKey:engine.key,notices,error:failures.length?failures.slice(0,2).join("; "):undefined};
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
