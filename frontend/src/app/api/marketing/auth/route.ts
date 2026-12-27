import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, createAdminSession, authenticateMarketingActor } from "@/lib/marketing-auth";
import { timingSafeEqual } from "node:crypto";
export const dynamic = "force-dynamic";
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export async function GET(req:NextRequest){\n const actor=authenticateMarketingActor(req);\n if(!actor)return NextResponse.json({authenticated:false},{status:401});\n return NextResponse.json({authenticated:true,actor});\n}\nexport async function POST(req:NextRequest){
 try{
  const body=await req.json();
  const adminId=typeof body.adminId==="string"?body.adminId:"";
  const password=typeof body.password==="string"?body.password:"";
  const expectedId=process.env.CSCSKB_ADMIN_ID, expectedPassword=process.env.CSCSKB_ADMIN_PASSWORD, secret=process.env.CSCSKB_ADMIN_SESSION_SECRET;
  if(!expectedId||!expectedPassword||!secret)return NextResponse.json({error:"Admin authentication is not configured on the server."},{status:503});
  if(!equal(adminId,expectedId)||!equal(password,expectedPassword))return NextResponse.json({error:"Invalid admin username or password."},{status:401});
  const session=createAdminSession({id:expectedId,role:"owner_admin"});
  const response=NextResponse.json({authenticated:true});
  response.cookies.set(ADMIN_SESSION_COOKIE,session.value,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/marketing",maxAge:session.maxAge});
  return response;
 }catch{return NextResponse.json({error:"Invalid login request."},{status:400});}
}
export async function DELETE(){
 const response=NextResponse.json({authenticated:false});
 response.cookies.set(ADMIN_SESSION_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/marketing",maxAge:0});
 return response;
}
