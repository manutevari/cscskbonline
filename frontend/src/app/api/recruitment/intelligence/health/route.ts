import { NextResponse } from "next/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){
 const checks={
  discovery:Boolean(process.env.TAVILY_API_KEY||process.env.tavily_key),
  postgres:Boolean((process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL)&&process.env.SUPABASE_SERVICE_ROLE_KEY),
  embeddings:Boolean(process.env.OPENAI_API_KEY),
  ragModel:Boolean(process.env.OPENAI_API_KEY||process.env.OPENROUTER_API_KEY),
  whatsapp:Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID&&process.env.CSC_OWNER_WHATSAPP)
 };
 return NextResponse.json({checkedAt:new Date().toISOString(),checks,ready:Object.values(checks).every(Boolean),note:"Configuration presence only; database schema, external provider connectivity and delivery are not verified by this endpoint."},{headers:{"Cache-Control":"no-store"}});
}
