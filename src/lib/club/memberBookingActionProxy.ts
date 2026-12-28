import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest,clubCookieNames,UpstreamClubError } from "@/lib/club/serverCasher";
import {memberCancelRequest,memberCancelResponse,memberRescheduleRequest,memberPreviewResponse,memberConfirmResponse,sameBookingSlot} from "./memberBookingActions";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const fail=(code:string,status:number)=>reply({ok:false,code},status);
const unavailable=()=>fail("ACTION_UNAVAILABLE",503);
export async function memberBookingAction(req:NextRequest,action:"cancel"|"reschedule"){
  // Same origin and verified opaque cookie, never caller identity or a phone selector.
  const origin=process.env.CUT_CLUB_PUBLIC_ORIGIN||(process.env.NODE_ENV==="production"?"https://cutsaloon.com":req.nextUrl.origin);
  if(req.headers.get("origin")!==origin || !req.headers.get("content-type")?.startsWith("application/json"))
    return fail("ORIGIN_REQUIRED",403);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return fail("SESSION_REQUIRED",401);
  if(req.nextUrl.search)return fail("INVALID_REQUEST",400);
  let input:unknown;try{const raw=await req.text();if(raw.length>10000)return fail("INVALID_REQUEST",400);input=JSON.parse(raw);}catch{return fail("INVALID_REQUEST",400)}
  try{
    if(action==="cancel"){
      const parsed=memberCancelRequest.safeParse(input);
      if(!parsed.success)return fail("INVALID_REQUEST",400);
      const output=memberCancelResponse.safeParse(await casherMemberRequest("/booking/cancel",{method:"POST",sessionToken:token,body:parsed.data}));
      if(!output.success||output.data.cancellation.code!==parsed.data.code)return unavailable();
      return reply(output.data);
    }
    const parsed=memberRescheduleRequest.safeParse(input);
    if(!parsed.success)return fail("INVALID_REQUEST",400);
    const raw=await casherMemberRequest("/booking/reschedule",{method:"POST",sessionToken:token,body:parsed.data});
    if(parsed.data.action==="preview"){
      const output=memberPreviewResponse.safeParse(raw);
      if(!output.success||output.data.preview.code!==parsed.data.code||!sameBookingSlot(output.data.preview,{date:parsed.data.workDate,time:parsed.data.time,dayOffset:parsed.data.dayOffset})||output.data.preview.expiresAtMs<=Date.now())return unavailable();
      return reply(output.data);
    }
    const output=memberConfirmResponse.safeParse(raw);
    if(!output.success||output.data.reschedule.code!==parsed.data.code)return unavailable();
    return reply(output.data);
  }catch(e){
    // Backend owns eligibility/ownership/idempotency; intentionally suppress raw details.
    if(e instanceof UpstreamClubError){
      if(e.status===401&&e.code==="SESSION_REQUIRED")return fail("SESSION_REQUIRED",401);
      if(e.status===404)return fail("ACTION_REQUIRES_RECEPTION",404);
      if(e.status===409)return fail("ACTION_REQUIRES_RECEPTION",409);
      if(e.status===400)return fail("INVALID_REQUEST",400);
      if(e.status===429)return fail("ACTION_UNAVAILABLE",429);
    }
    return unavailable();
  }
}
