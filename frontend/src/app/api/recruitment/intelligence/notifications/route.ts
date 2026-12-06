import { NextRequest, NextResponse } from "next/server";
import { authenticateMarketingActor, unauthorized } from "@/lib/marketing-auth";
import { listQueuedNotifications } from "@/lib/recruitment-persistence";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const actor=authenticateMarketingActor(request);
 if(!actor||actor.role!=="owner_admin")return unauthorized();
 try{const items=await listQueuedNotifications(50);return NextResponse.json({items,delivery:"queued_only",message:"No external messages are sent by this endpoint."},{headers:{"Cache-Control":"no-store"}});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Notification queue unavailable."},{status:503});}
}
