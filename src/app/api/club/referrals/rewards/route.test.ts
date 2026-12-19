import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
const fake=vi.hoisted(()=>({get:vi.fn(),upstream:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
vi.mock('@/lib/club/serverCasher',()=>({clubCookieNames:{session:'session'},casherMemberRequest:fake.upstream,UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code)}}}));
import {GET,POST,PUT,PATCH,DELETE,OPTIONS} from './route';
const token='A'.repeat(43);
const data={ok:true,status:'ACTIVE',rewards:{coins:85.25,promoCreditMinor:4500,creditEarnedMinor:7500,creditSpentMinor:3000,vouchers:[{voucherId:8,discountBps:2500,source:'PROGRAM',redemptionEnabled:false}],financiallyEnabled:false}};
describe('referral rewards read-only BFF',()=>{
 beforeEach(()=>{vi.stubEnv('CUT_CLUB_WEBSITE_DYNAMIC_REWARDS_READ_ENABLED','true');fake.get.mockReset().mockReturnValue({value:token});fake.upstream.mockReset().mockResolvedValue(data);});
 afterEach(()=>vi.unstubAllEnvs());
 it('denies disabled and invalid session before upstream access',async()=>{
  vi.stubEnv('CUT_CLUB_WEBSITE_DYNAMIC_REWARDS_READ_ENABLED','false');expect((await GET()).status).toBe(503);
  vi.stubEnv('CUT_CLUB_WEBSITE_DYNAMIC_REWARDS_READ_ENABLED','true');fake.get.mockReturnValue({value:'invalid'});expect((await GET()).status).toBe(401);
  expect(fake.upstream).not.toHaveBeenCalled();
 });
 it('uses only session and preserves read-only separate units',async()=>{
  const r=await GET();expect(r.status).toBe(200);expect(await r.json()).toEqual(data);
  expect(fake.upstream).toHaveBeenCalledExactlyOnceWith('/referrals/rewards',{sessionToken:token});
  expect(r.headers.get('cache-control')).toContain('no-store');expect(r.headers.get('access-control-allow-origin')).toBeNull();
 });
 it('keeps link-required separate from zero balance',async()=>{
  fake.upstream.mockResolvedValue({ok:true,status:'LINK_REQUIRED',rewards:null});
  expect(await (await GET()).json()).toEqual({ok:true,status:'LINK_REQUIRED',rewards:null});
 });
 it.each([{...data,rewards:{...data.rewards,promoCreditMinor:4501}},{...data,rewards:{...data.rewards,financiallyEnabled:true}},
  {...data,rewards:{...data.rewards,vouchers:[...data.rewards.vouchers,...data.rewards.vouchers]}}])('denies invalid upstream payload %#',async(d)=>{
  fake.upstream.mockResolvedValue(d);expect((await GET()).status).toBe(502);
 });
 it('does not forward mutation or preflight',async()=>{
  for(const fn of [POST,PUT,PATCH,DELETE,OPTIONS])expect((await fn()).status).toBe(403);
  expect(fake.upstream).not.toHaveBeenCalled();
 });
});
