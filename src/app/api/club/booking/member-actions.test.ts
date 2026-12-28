// @vitest-environment node
import { beforeEach,describe,it,expect,vi } from "vitest";
import { NextRequest } from "next/server";
const upstream=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/club/serverCasher",()=>({casherMemberRequest:upstream,clubCookieNames:{session:"cutclub_session"},UpstreamClubError:class extends Error {constructor(public status:number,public code:string){super(code)}}}));
import { POST as cancel } from "./cancel/route";
import { POST as reschedule } from "./reschedule/route";
import { UpstreamClubError } from "@/lib/club/serverCasher";
const token="a".repeat(43),code="BK-ABCD",requestId="534f98db-1ef5-4d48-877f-eca089dac101";
const req=(body:unknown,options:{origin?:string;cookie?:boolean;query?:string}={})=>new NextRequest("https://cutsaloon.com/api/club/booking/reschedule"+(options.query??""),{method:"POST",body:JSON.stringify(body),headers:{"Content-Type":"application/json",origin:options.origin??"https://cutsaloon.com",...(options.cookie===false?{}:{cookie:"cutclub_session="+token})}});
beforeEach(()=>{upstream.mockReset();vi.stubEnv("CUT_CLUB_PUBLIC_ORIGIN","https://cutsaloon.com");});
describe("signed member action BFF boundaries",()=>{
 it("rejects missing cookie, cross-site, caller identity/query, and bad request ID without upstream",async()=>{
  const body={code,requestId};
  expect((await cancel(req(body,{cookie:false}))).status).toBe(401);
  expect((await cancel(req(body,{origin:"https://else.invalid"}))).status).toBe(403);
  expect((await cancel(req({...body,phone:"01000000000"}))).status).toBe(400);
  expect((await cancel(req(body,{query:"?tenant=other"}))).status).toBe(400);
  expect((await cancel(req({...body,requestId:"bad"}))).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
 });
 it("forwards only signed cancellation command and validates authoritative code and output",async()=>{
  const result={ok:true,cancellation:{code,status:"cancelled",cancelledAt:null,idempotentReplay:false}};
  upstream.mockResolvedValue(result);
  const r=await cancel(req({code,requestId}));
  expect(r.status).toBe(200);expect(await r.json()).toEqual(result);
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(upstream).toHaveBeenCalledWith("/booking/cancel",{method:"POST",sessionToken:token,body:{code,requestId}});
  upstream.mockResolvedValue({...result,cancellation:{...result.cancellation,code:"BK-EFGH"}});
  expect((await cancel(req({code,requestId}))).status).toBe(503);
 });
 it("preview validates actual date/time/dayOffset, cannot select a replacement barber, and confirm token stays in body",async()=>{
  const preview={action:"preview",code,workDate:"2027-01-02",time:"13:30",dayOffset:0};
  expect((await reschedule(req({...preview,workDate:"2027-02-30"}))).status).toBe(400);
  expect((await reschedule(req({...preview,barberId:42}))).status).toBe(400);
  expect((await reschedule(req({...preview,time:"25:00"}))).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
  const offer={ok:true,preview:{code,date:preview.workDate,time:preview.time,dayOffset:0,durationMinutes:30,offerToken:"synthetic-offer-token",expiresAtMs:Date.now()+60000}};
  upstream.mockResolvedValue(offer);
  expect(await (await reschedule(req(preview))).json()).toEqual(offer);
  expect(upstream).toHaveBeenCalledWith("/booking/reschedule",{method:"POST",sessionToken:token,body:preview});
  const confirmed={ok:true,reschedule:{code,status:"confirmed",date:preview.workDate,time:preview.time,dayOffset:0,idempotentReplay:false}};
  upstream.mockResolvedValue(confirmed);
  const confirm={action:"confirm",code,offerToken:"synthetic-offer-token",requestId};
  expect(await (await reschedule(req(confirm))).json()).toEqual(confirmed);
  expect(upstream).toHaveBeenCalledWith("/booking/reschedule",{method:"POST",sessionToken:token,body:confirm});
 });
 it("upstream rejection never passes raw details to browser",async()=>{
  upstream.mockRejectedValue(new UpstreamClubError(409,"BOOKING_HAS_PAYMENT"));
  const response=await cancel(req({code,requestId}));
  expect(response.status).toBe(409);expect(await response.json()).toEqual({ok:false,code:"ACTION_REQUIRES_RECEPTION"});
 });
});
