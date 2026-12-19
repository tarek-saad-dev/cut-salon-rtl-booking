import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const fake=vi.hoisted(()=>({get:vi.fn(),upstream:vi.fn(),member:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
vi.mock('@/lib/club/serverCasher',()=>({clubCookieNames:{session:'session'},casherMemberRequest:fake.upstream,readCutClubMember:fake.member,UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code)}}}));
import {GET,POST} from './route';
const token='A'.repeat(43);
const active={ok:true,referral:{status:'ACTIVE',code:'CUT-'+ 'A'.repeat(24),canActivate:false,summary:{successfulReferrals:2,availableRewards:1,usedRewards:0}}};
const post=(body='')=>new NextRequest('http://localhost/api/club/referrals',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body});
describe('referrals BFF',()=>{
 beforeEach(()=>{vi.stubEnv('CUT_CLUB_WEBSITE_REFERRALS_ENABLED','true');fake.get.mockReset().mockReturnValue({value:token});fake.member.mockReset().mockResolvedValue({linkStatus:'ACTIVE'});fake.upstream.mockReset().mockResolvedValue(active)});
 it('blocks disabled and guest requests without upstream calls',async()=>{vi.stubEnv('CUT_CLUB_WEBSITE_REFERRALS_ENABLED','false');expect((await GET()).status).toBe(503);vi.stubEnv('CUT_CLUB_WEBSITE_REFERRALS_ENABLED','true');fake.get.mockReturnValue(undefined);expect((await GET()).status).toBe(401);expect(fake.upstream).not.toHaveBeenCalled();expect(fake.member).not.toHaveBeenCalled()});
 it('blocks unlinked members before referrals',async()=>{fake.member.mockResolvedValue({linkStatus:'UNLINKED'});expect((await GET()).status).toBe(403);expect(fake.upstream).not.toHaveBeenCalled()});
 it('validates responses and disables caching',async()=>{const r=await GET();expect(await r.json()).toEqual(active);expect(r.headers.get('cache-control')).toContain('no-store');fake.upstream.mockResolvedValue({ok:true,referral:{...active.referral,code:'fake'}});expect((await GET()).status).toBe(502)});
 it('requires same origin and empty body, and activates only on explicit POST',async()=>{expect((await POST(new NextRequest('http://localhost/api/club/referrals',{method:'POST'}))).status).toBe(403);expect((await POST(post('{"clientId":1}'))).status).toBe(400);expect(fake.upstream).not.toHaveBeenCalled();expect((await POST(post())).status).toBe(200);expect(fake.upstream).toHaveBeenCalledWith('/referrals',{method:'POST',sessionToken:token})});
});
