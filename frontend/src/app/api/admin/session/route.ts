import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
export const runtime="nodejs";
const COOKIE="csc_admin_session";
function sign(v:string){const s=process.env.ADMIN_SESSION_SECRET;if(!s)throw new Error("ADMIN_SESSION_SECRET missing");return createHmac("sha256",s).update(v).digest("hex");}
export function isAdminSession(req:NextRequest){try{const c=req.cookies.get(COOKIE)?.value||"",[v,sig]=c.split(".");if(!v||!sig||Number(v)<Date.now())return false;const a=Buffer.from(sig),b=Buffer.from(sign(v));return a.length===b.length&&timingSafeEqual(a,b);}catch{return false;}}
export async function POST(req:NextRequest){if(!process.env.ADMIN_PASSWORD||!process.env.ADMIN_SESSION_SECRET)return NextResponse.json({error:"Admin login is not configured."},{status:503});const body=await req.json().catch(()=>({}));const a=Buffer.from(String(body.password||"")),b=Buffer.from(process.env.ADMIN_PASSWORD);if(a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Incorrect password."},{status:401});const exp=String(Date.now()+8*60*60*1000),res=NextResponse.json({authenticated:true});res.cookies.set(COOKIE,exp+"."+sign(exp),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/admin",maxAge:28800});return res;}
export async function GET(req:NextRequest){return NextResponse.json({authenticated:isAdminSession(req)});}
export async function DELETE(){const res=NextResponse.json({authenticated:false});res.cookies.set(COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/admin",maxAge:0});return res;}
