import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OFFICIAL_DOMAINS = [
  "ssc.gov.in","uppsc.up.nic.in","uppsc.up.gov.in","upsssc.gov.in","uppbpb.gov.in",
  "rrbapply.gov.in","rrbcdg.gov.in","upessc.up.gov.in","apply.upessc.org","nta.ac.in",
  "ctet.nic.in","cbse.gov.in","nielit.gov.in","upsc.gov.in","ibps.in","sbi.co.in",
  "rbi.org.in","joinindianarmy.nic.in","joinindiannavy.gov.in","agnipathvayu.cdac.in",
  "upmsp.edu.in","navodaya.gov.in","licindia.in","updeled.gov.in","allahabadhighcourt.in",
  "cpct.mp.gov.in","rkcl.in"
];
const DATE_KEYS = ["start","last","correction","examDate","admit","result"] as const;
type DateKey = typeof DATE_KEYS[number];

function officialUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && OFFICIAL_DOMAINS.some(domain => url.hostname === domain || url.hostname.endsWith("." + domain));
  } catch { return false; }
}
function validDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
function evidenceDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (validDate(text)) return text;
  const isoLike = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (isoLike) {
    const [, day, month, year] = isoLike;
    const d = new Date(Date.UTC(Number(year), Number(month)-1, Number(day)));
    return d.getUTCFullYear()===Number(year) && d.getUTCMonth()===Number(month)-1 && d.getUTCDate()===Number(day) ? d.toISOString().slice(0,10) : null;
  }
  const named = text.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if (named) {
    const months=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
    const month=months.indexOf(named[2].slice(0,3).toLowerCase());
    if (month<0) return null;
    const d=new Date(Date.UTC(Number(named[3]),month,Number(named[1])));
    return d.getUTCFullYear()===Number(named[3]) && d.getUTCMonth()===month && d.getUTCDate()===Number(named[1]) ? d.toISOString().slice(0,10) : null;
  }
  return null;
}
function config() {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Supabase server credentials are not configured.");
  return { base: base.replace(/\/$/, ""), key };
}
async function db(path: string, method = "GET", body?: unknown, prefer = "return=representation") {
  const {base,key} = config();
  const response = await fetch(base + "/rest/v1/" + path, {
    method,
    headers: { apikey:key, Authorization:"Bearer "+key, "Content-Type":"application/json", Prefer:prefer },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache:"no-store", signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Recruitment review database request failed ("+response.status+"): "+(await response.text()).slice(0,350));
  return response.status === 204 ? null : response.json();
}

export async function GET(request: NextRequest) {
  const actor = authenticateMarketingActor(request);
  if (!actor || actor.role !== "owner_admin") return unauthorized();
  try {
    const rows = await db("recruitment_documents?select=id,title,organization,engine_key,exam_key,cycle_key,source_url,source_domain,candidate_dates,verification_status,last_seen_at,content_hash&verification_status=in.(pending_review,conflicting,discovery_lead)&order=last_seen_at.desc&limit=100");
    const documents = Array.isArray(rows) ? rows : [];
    const ids = documents.map((row:any)=>row.id).filter(Boolean);
    let evidence:any[] = [];
    if (ids.length) {
      const params = new URLSearchParams({select:"document_id,source_url,source_title,evidence_status,excerpt,retrieved_at,metadata",document_id:"in.("+ids.join(",")+")",order:"retrieved_at.desc",limit:"500"});
      const found = await db("recruitment_evidence?"+params.toString());
      evidence = Array.isArray(found) ? found : [];
    }
    return NextResponse.json({documents,evidence,count:documents.length},{headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    return NextResponse.json({error:error instanceof Error?error.message:"Could not load review queue."},{status:503});
  }
}

export async function POST(request: NextRequest) {
  const actor = authenticateMarketingActor(request);
  if (!actor || actor.role !== "owner_admin") return unauthorized();
  try {
    const body = await request.json();
    const documentId = typeof body.documentId === "string" ? body.documentId : "";
    const examKey = typeof body.examKey === "string" ? body.examKey.trim() : "";
    const cycleKey = typeof body.cycleKey === "string" && body.cycleKey.trim() ? body.cycleKey.trim() : null;
    const approved = body.fields && typeof body.fields === "object" && !Array.isArray(body.fields) ? body.fields : {};
    if (!/^[0-9a-f-]{36}$/i.test(documentId) || !/^[a-z0-9-]{2,80}$/.test(examKey) || (cycleKey && !/^[a-z0-9:-]{2,100}$/i.test(cycleKey))) {
      return NextResponse.json({error:"Valid documentId, examKey and optional cycleKey are required."},{status:400});
    }
    const currentRows = await db("recruitment_documents?id=eq."+encodeURIComponent(documentId)+"&select=id,source_url,source_domain,candidate_dates,verification_status,engine_key&limit=1");
    const current = Array.isArray(currentRows) ? currentRows[0] : null;
    if (!current || !officialUrl(current.source_url)) return NextResponse.json({error:"Document not found or source is not on the official-domain allowlist."},{status:404});
    if (!["pending_review","conflicting","discovery_lead","verified"].includes(current.verification_status)) return NextResponse.json({error:"This document cannot be reviewed in its current state."},{status:409});
    const prior = current.candidate_dates && typeof current.candidate_dates === "object" ? current.candidate_dates : {};
    const nextDates:Record<string,string> = {...prior};
    const accepted: string[] = [];
    for (const key of DATE_KEYS) {
      if (approved[key] === undefined) continue;
      if (!validDate(approved[key])) return NextResponse.json({error:"Invalid ISO date for "+key+"."},{status:400});
      nextDates[key] = approved[key];
      accepted.push(key);
    }
    if (!accepted.length) return NextResponse.json({error:"Provide at least one date field to approve."},{status:400});
    const evParams = new URLSearchParams({select:"id,metadata,source_url",document_id:"eq."+documentId,evidence_status:"in.(pending_review,officially_confirmed)",order:"retrieved_at.desc",limit:"100"});
    const evidenceRows = await db("recruitment_evidence?"+evParams.toString());
    const aliases:Record<string,string[]> = {start:["formStartDate","start"],last:["lastDate","last"],correction:["correctionDate","correction"],examDate:["examDate"],admit:["admitCardDate","admit"],result:["resultDate","result"]};
    const evidenceList = Array.isArray(evidenceRows) ? evidenceRows : [];
    const evidenceForField:Record<string,any> = {};
    for (const key of accepted) {
      const match = evidenceList.find((e:any) => {
        if (!officialUrl(e.source_url)) return false;
        const fields = e.metadata?.fieldEvidence || {};
        return aliases[key].some(alias => evidenceDate(fields[alias]?.value) === nextDates[key] && fields[alias]?.sourceUrl === e.source_url);
      });
      if (!match) return NextResponse.json({error:"Approval blocked: "+key+" has no matching field-level evidence from an allowlisted official source."},{status:422});
      evidenceForField[key] = match;
    }
    const approvedAt = new Date().toISOString();
    for (const [key, evidence] of Object.entries(evidenceForField)) {
      const previousMetadata = evidence.metadata && typeof evidence.metadata === "object" ? evidence.metadata : {};
      const approvedFields = Array.isArray(previousMetadata.approvedFields) ? previousMetadata.approvedFields : [];
      await db("recruitment_evidence?id=eq."+encodeURIComponent(evidence.id),"PATCH",{
        evidence_status:"officially_confirmed",
        metadata:{...previousMetadata,approvedFields:[...new Set([...approvedFields,key])],approvedBy:actor.id,approvedAt}
      },"return=minimal");
    }
    const fieldKeys: Record<string,string> = {
      start:"application_start", last:"application_last_date",
      correction:"correction_window_end", examDate:"exam_date",
      admit:"admit_card_date", result:"result_date"
    };
    const fieldRows = accepted.map(key => {
      const evidence = evidenceForField[key];
      const fieldEvidence = evidence.metadata?.fieldEvidence || {};
      const alias = aliases[key].find(name => evidenceDate(fieldEvidence[name]?.value) === nextDates[key])!;
      const source = fieldEvidence[alias];
      return {
        document_id: documentId, evidence_id: evidence.id,
        exam_key: examKey, cycle_key: cycleKey,
        field_key: fieldKeys[key], date_value: nextDates[key],
        raw_value: String(source.value),
        source_url: evidence.source_url,
        source_excerpt: typeof source.excerpt === "string" ? source.excerpt.slice(0,1000) : evidence.excerpt || "",
        source_content_hash: evidence.metadata?.contentHash || null,
        verification_status: "approved", approved_by: actor.id,
        approved_at: approvedAt, last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });
    const dateRows = await db(
      "recruitment_date_fields?on_conflict=document_id,field_key,raw_value,evidence_id",
      "POST", fieldRows,
      "resolution=merge-duplicates,return=representation"
    );
    const savedDateRows = Array.isArray(dateRows) ? dateRows : [];
    if (savedDateRows.length !== fieldRows.length) {
      throw new Error("Date field approval did not return all stable date IDs.");
    }
    const updated = await db("recruitment_documents?id=eq."+encodeURIComponent(documentId),"PATCH",{
      exam_key:examKey,cycle_key:cycleKey,candidate_dates:nextDates,verification_status:"verified",
      verified_at:approvedAt,verified_by:actor.id,updated_at:approvedAt
    },"return=representation");
    for (const [key, evidence] of Object.entries(evidenceForField)) {
      const previousMetadata = evidence.metadata && typeof evidence.metadata === "object" ? evidence.metadata : {};
      const approvedFields = Array.isArray(previousMetadata.approvedFields) ? previousMetadata.approvedFields : [];
      await db("recruitment_evidence?id=eq."+encodeURIComponent(evidence.id),"PATCH",{
        evidence_status:"officially_confirmed",
        metadata:{...previousMetadata,approvedFields:[...new Set([...approvedFields,key])],approvedBy:actor.id,approvedAt}
      },"return=minimal");
    }
    return NextResponse.json({
      approved:true, document:Array.isArray(updated)?updated[0]:updated,
      approvedFields:accepted,
      dateFields:savedDateRows.map((row:any)=>({dateId:row.date_id,fieldKey:row.field_key,date:row.date_value,status:row.verification_status}))
    });
  } catch (error) {
    return NextResponse.json({error:error instanceof Error?error.message:"Could not approve recruitment evidence."},{status:503});
  }
}
