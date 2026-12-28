import {beforeEach,afterEach,describe,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
const upstream=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/club/serverCasher",()=>({
  clubCookieNames:{session:"__Host-cutclub_session",pending:"__Host-cutclub_pending"},
  casherMemberRequest:upstream,
  UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {POST as start} from "@/app/api/club/auth/message-confirmation/start/route";
import {POST as poll} from "@/app/api/club/auth/message-confirmation/poll/route";
import {POST as cancel} from "@/app/api/club/auth/message-confirmation/cancel/route";
import {POST as legacyStart} from "@/app/api/club/auth/start/route";
import {POST as legacyLogout} from "@/app/api/club/auth/logout/route";
const origin="https://cutsaloon.com",pending="A".repeat(43),session="B".repeat(43);
const req=(body:unknown={},cookie="",from=origin)=>new NextRequest(origin+"/api/club/auth/message-confirmation",{
  method:"POST",headers:{origin:from,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body)
});
const message="CUT CLUB: أؤكد تسجيل الدخول. طلب: "+"C".repeat(32);
describe("message sign-in BFF browser authority",()=>{
 beforeEach(()=>{upstream.mockReset();vi.stubEnv("NODE_ENV","production");vi.stubEnv("CUT_CLUB_PUBLIC_ORIGIN",origin);vi.stubEnv("CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED","true");vi.stubEnv("CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE","201012345678");});
 afterEach(()=>vi.unstubAllEnvs());
 it("rejects foreign origins and unbound poll without contacting the provider",async()=>{
   expect((await start(req({phone:"01001234567",purpose:"LOGIN"},"","https://foreign.invalid"))).status).toBe(403);
   expect((await poll(req({pendingToken:pending,verified:true}))).status).toBe(410);
   expect(upstream).not.toHaveBeenCalled();
 });
 it("sets only secure HttpOnly pending capability and never returns it in JSON",async()=>{
   upstream.mockResolvedValue({ok:true,pendingToken:pending,destinationPhone:"201012345678",message,expiresAtUtc:new Date(Date.now()+115000).toISOString()});
   const r=await start(req({phone:"01001234567",purpose:"LOGIN"}));
   expect(r.status).toBe(200);const body=await r.json();
   expect(body.whatsappLink).toMatch(/^https:\/\/wa\.me\/201012345678\?text=/);
   expect(JSON.stringify(body)).not.toContain(pending);
   const set=r.headers.get("set-cookie")??"";
   expect(set).toContain("__Host-cutclub_message_pending="+pending);
   expect(set).toContain("HttpOnly");expect(set).toContain("Secure");
   expect(r.headers.get("cache-control")).toContain("no-store");
 });
 it("rejects a destination differing from the server pin",async()=>{
   upstream.mockResolvedValue({ok:true,pendingToken:pending,destinationPhone:"201199999999",message,expiresAtUtc:new Date(Date.now()+115000).toISOString()});
   const r=await start(req({phone:"01001234567",purpose:"LOGIN"}));
   expect(r.status).toBe(503);expect(r.headers.get("set-cookie")).toBeNull();
 });
 it("pending proof cannot mint a session; only exact upstream verified status can",async()=>{
   upstream.mockResolvedValueOnce({ok:true,status:"PENDING"});
   let r=await poll(req({verified:true},"__Host-cutclub_message_pending="+pending));
   expect(await r.json()).toEqual({ok:true,status:"PENDING"});expect(r.headers.get("set-cookie")).toBeNull();
   expect(upstream).toHaveBeenCalledWith("/auth/message-confirmation/poll",{method:"POST",body:{pendingToken:pending}});
   upstream.mockResolvedValueOnce({ok:true,status:"ACTIVE",sessionToken:session});
   r=await poll(req({},"__Host-cutclub_message_pending="+pending));
   const result=await r.json();expect(result).toEqual({ok:true,status:"ACTIVE"});
   expect(r.headers.get("set-cookie")).toContain("__Host-cutclub_session="+session);
   expect(r.headers.get("set-cookie")).toContain("__Host-cutclub_message_pending=;");
 });
 it("when disabled, conventional OTP and logout never call message routes even with a stale pending cookie",async()=>{
   vi.stubEnv("CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED","false");
   upstream.mockResolvedValueOnce({ok:true,pendingToken:pending,resendAfterSec:60});
   const stale="__Host-cutclub_message_pending="+pending;
   let r=await legacyStart(req({phone:"01001234567",purpose:"LOGIN"},stale));
   expect(r.status).toBe(200);
   expect(upstream.mock.calls).toEqual([["/auth/start",{method:"POST",body:{phone:"01001234567",purpose:"LOGIN"}}]]);
   expect(r.headers.get("set-cookie")).toContain("__Host-cutclub_message_pending=;");
   upstream.mockClear();r=await legacyLogout(req({},stale));
   expect(r.status).toBe(200);expect(upstream).not.toHaveBeenCalled();
   r=await cancel(req({},stale));expect(r.status).toBe(200);expect(upstream).not.toHaveBeenCalled();
 });
 it("cancel uses only the current pending cookie, not caller's body token",async()=>{
   upstream.mockResolvedValue({ok:true});
   const r=await cancel(req({pendingToken:"Z".repeat(43)},"__Host-cutclub_message_pending="+pending));
   expect(r.status).toBe(200);expect(upstream).toHaveBeenCalledWith("/auth/message-confirmation/cancel",{method:"POST",body:{pendingToken:pending}});
   expect(r.headers.get("set-cookie")).toContain("__Host-cutclub_message_pending=;");
 });
});
