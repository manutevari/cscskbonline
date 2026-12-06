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
 const radarReady=checks.discovery&&checks.postgres;
 return NextResponse.json({checkedAt:new Date().toISOString(),checks,radarReady,ready:radarReady,note:"Configuration presence only; database schema, provider connectivity, cron execution and delivery are not verified. Embeddings and WhatsApp are optional for the official-notice radar."},{headers:{"Cache-Control":"no-store"}});
}
