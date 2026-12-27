import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

export type MarketingRole = "owner_admin" | "marketing_manager" | "service_expert" | "operations_manager";
export type MarketingActor = { id: string; role: MarketingRole };
const CONFIG: Record<MarketingRole,{token:string;id:string}> = {
 owner_admin:{token:"CSCSKB_MARKETING_OWNER_TOKEN",id:"CSCSKB_MARKETING_OWNER_ID"},
 marketing_manager:{token:"CSCSKB_MARKETING_MANAGER_TOKEN",id:"CSCSKB_MARKETING_MANAGER_ID"},
 service_expert:{token:"CSCSKB_MARKETING_EXPERT_TOKEN",id:"CSCSKB_MARKETING_EXPERT_ID"},
 operations_manager:{token:"CSCSKB_MARKETING_OPERATIONS_TOKEN",id:"CSCSKB_MARKETING_OPERATIONS_ID"}
};
export const ADMIN_SESSION_COOKIE = "cscskb_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
function secret(){return process.env.CSCSKB_ADMIN_SESSION_SECRET||"";}
function sign(value:string){return createHmac("sha256",secret()).update(value).digest("base64url");}
export function createAdminSession(actor:MarketingActor){
 const payload=Buffer.from(JSON.stringify({id:actor.id,role:actor.role,exp:Math.floor(Date.now()/1000)+SESSION_TTL_SECONDS})).toString("base64url");
 return {value:payload+"."+sign(payload),maxAge:SESSION_TTL_SECONDS};
}
function verifySession(value:string):MarketingActor|null{
 const [payload,signature,...rest]=value.split(".");
 if(!payload||!signature||rest.length||!secret())return null;
 const expected=sign(payload);
 const a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
  if(typeof data.exp!=="number"||data.exp<=Math.floor(Date.now()/1000)||typeof data.id!=="string"||data.role!=="owner_admin")return null;
  return {id:data.id,role:data.role};
 }catch{return null;}
}
export function authenticateMarketingActor(request:NextRequest):MarketingActor|null {
 const cookie=request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
 if(cookie){const actor=verifySession(cookie);if(actor)return actor;}
 const header=request.headers.get("authorization")||"";
 if(!header.startsWith("Bearer "))return null;
 const supplied=header.slice(7); if(!supplied)return null;
 for(const role of Object.keys(CONFIG) as MarketingRole[]){
  const config=CONFIG[role], expected=process.env[config.token];
  if(expected && supplied.length===expected.length && supplied===expected)
   return {id:process.env[config.id]||role,role};
 }
 const legacy=process.env.CSCSKB_MARKETING_ADMIN_TOKEN;
 if(legacy && supplied.length===legacy.length && supplied===legacy)return {id:process.env.CSCSKB_MARKETING_OWNER_ID||"legacy_owner",role:"owner_admin"};
 return null;
}
export function unauthorized(){return Response.json({error:"Unauthorized: sign in with your CSCSKB admin credentials."},{status:401});}
