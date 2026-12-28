import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from "@/lib/club/serverCasher";
import { memberUpcomingResponse } from "@/lib/club/memberUpcoming";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
/** Only the server-held opaque session identifies the member. No phone, body or query selectors. */
export async function GET(req:NextRequest){
  if(req.nextUrl.search) return reply({ok:false,code:"INVALID_REQUEST"},400);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token || !/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:"SESSION_REQUIRED"},401);
  try{
    const result=memberUpcomingResponse.safeParse(await casherMemberRequest("/booking/upcoming",{sessionToken:token}));
    if(!result.success)return reply({ok:false,code:"APPOINTMENTS_UNAVAILABLE"},503);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError && e.status===401 && e.code==="SESSION_REQUIRED")
      return reply({ok:false,code:"SESSION_REQUIRED"},401);
    if(e instanceof UpstreamClubError && e.status===409 && e.code==="ACCOUNT_LINK_REQUIRED")
      return reply({ok:false,code:"ACCOUNT_LINK_REQUIRED"},409);
    return reply({ok:false,code:"APPOINTMENTS_UNAVAILABLE"},503);
  }
}
