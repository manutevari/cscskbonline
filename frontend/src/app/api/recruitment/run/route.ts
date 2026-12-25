import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";
import { runRecruitmentGraph } from "@/lib/recruitment-langgraph";
import { persistRecruitmentRun } from "@/lib/recruitment-persistence";
import { extractNoticeDates } from "@/lib/recruitment-date-extraction";
import { persistDateObservations } from "@/lib/recruitment-date-persistence";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export async function POST(request: NextRequest) {
 const actor=authenticateMarketingActor(request);if(!actor||actor.role!=="owner_admin")return unauthorized();
 if(!process.env.TAVILY_API_KEY&&!process.env.tavily_key)return NextResponse.json({error:"Tavily API key is not configured.",setupRequired:true},{status:503});
 if(!process.env.COHERE_API_KEY)return NextResponse.json({error:"Cohere API key is not configured for corrected date extraction.",setupRequired:true},{status:503});
 try{
  const result=await runRecruitmentGraph();let persistence:unknown={saved:0,skipped:true,reason:"Database persistence is not configured."};
  const metrics={noticesProcessed:0,chunksProcessed:0,observationsExtracted:0,observationsSaved:0,conflicts:0,errors:[] as string[]};
  if(result.pendingReview.length&&process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY){
   try{persistence=await persistRecruitmentRun(result.pendingReview);}catch(error){persistence={saved:0,skipped:true,reason:error instanceof Error?error.message:"Persistence failed."};}
   let cursor=0;const workers=Array.from({length:Math.min(3,result.pendingReview.length)},async()=>{while(true){const i=cursor++;if(i>=result.pendingReview.length)return;const notice=result.pendingReview[i];try{const extracted=await extractNoticeDates(notice.text||notice.chunks.map(c=>c.text).join("\n\n"));metrics.noticesProcessed++;metrics.chunksProcessed+=extracted.chunksProcessed;metrics.observationsExtracted+=extracted.observations.length;metrics.errors.push(...extracted.errors.map(e=>notice.engineKey+": "+e));if(extracted.observations.length){const saved=await persistDateObservations(notice.url,extracted.observations);metrics.observationsSaved+=saved.saved;metrics.conflicts+=saved.conflicts;}}catch(error){metrics.errors.push(notice.engineKey+": "+(error instanceof Error?error.message:"date extraction failed"));}}});await Promise.all(workers);
  }
  return NextResponse.json({runId:result.runId,completedAt:result.completedAt,engineCount:result.engineResults.length,noticeCount:result.notices.length,pendingReviewCount:result.pendingReview.length,errors:result.errors,notices:result.pendingReview.map(({text,chunks,...notice})=>notice),persistence,dateExtraction:metrics,message:"Extracted date observations are saved as pending_review with evidence. Public Exam Register dates remain unchanged until human verification."},{headers:{"Cache-Control":"no-store, max-age=0"}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Recruitment workflow failed."},{status:502});}
}
