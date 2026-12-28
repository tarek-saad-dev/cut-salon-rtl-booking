// @vitest-environment node
import { describe,expect,it,vi,beforeEach } from "vitest";
import { NextRequest } from "next/server";
const upstream=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/club/serverCasher",()=>({casherMemberRequest:upstream,clubCookieNames:{session:"cutclub_session"},
  UpstreamClubError:class extends Error {constructor(public status:number,public code:string){super(code)}}}));
import { GET } from "./route";
import { UpstreamClubError } from "@/lib/club/serverCasher";
const token="a".repeat(43);
const req=(query="",cookie?:string)=>new NextRequest("https://cutsaloon.com/api/club/booking/upcoming"+query,{headers:cookie?{cookie:"cutclub_session="+cookie}:{}});
beforeEach(()=>{upstream.mockReset();});
describe("member upcoming BFF",()=>{
  it("never calls upstream without a valid session or when query selectors supplied",async()=>{
    for(const r of [req(),req("","bad")])expect((await GET(r)).status).toBe(401);
    expect((await GET(req("?phone=01000000000",token))).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });
  it("uses only the session and no-store, rejects unexpected upstream fields",async()=>{
    upstream.mockResolvedValue({ok:true,bookings:[],meta:{count:0,hasMore:false}});
    const r=await GET(req("",token));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("private, no-store");
    expect(upstream).toHaveBeenCalledWith("/booking/upcoming",{sessionToken:token});
    upstream.mockResolvedValue({ok:true,bookings:[],meta:{count:0,hasMore:false},phone:"01000000000"});
    expect((await GET(req("",token))).status).toBe(503);
  });
  it("only projects known status codes, not upstream details",async()=>{
    for(const [status,code] of [[401,"SESSION_REQUIRED"],[409,"ACCOUNT_LINK_REQUIRED"],[503,"APPOINTMENTS_UNAVAILABLE"]] as const){
      upstream.mockRejectedValue(new UpstreamClubError(status,code));
      const r=await GET(req("",token));expect(r.status).toBe(status);expect(await r.json()).toEqual({ok:false,code});
    }
    upstream.mockRejectedValue(new UpstreamClubError(401,"UNAUTHORIZED"));
    expect((await GET(req("",token))).status).toBe(503);
  });
});
