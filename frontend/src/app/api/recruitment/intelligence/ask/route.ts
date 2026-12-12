import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";
import { answerRecruitmentQuestion } from "@/lib/recruitment-persistence";
const rateWindow=new Map<string,{start:number,count:number}>();
function limited(request:Request){const ip=(request.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim().slice(0,80);const now=Date.now();const item=rateWindow.get(ip);if(!item||now-item.start>60000){rateWindow.set(ip,{start:now,count:1});return false;}item.count++;return item.count>8;}
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest){
 const actor=authenticateMarketingActor(request);
 if(!actor||actor.role!=="owner_admin")return unauthorized();
 if(limited(request))return NextResponse.json({error:"Rate limit exceeded."},{status:429});
 try{
  const body=await request.json();
  const query=typeof body?.query==="string"?body.query.trim().slice(0,500):"";
  const state=typeof body?.state==="string"?body.state.trim().slice(0,80):"All States";
  const category=typeof body?.category==="string"?body.category.trim().slice(0,80):"All Categories";
  if(!query)return NextResponse.json({error:"query is required"},{status:400});
  const result=await answerRecruitmentQuestion(query,state,category);
  return NextResponse.json(result,{headers:{"Cache-Control":"no-store, max-age=0"}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Grounded recruitment query failed."},{status:503,headers:{"Cache-Control":"no-store"}});}
}
