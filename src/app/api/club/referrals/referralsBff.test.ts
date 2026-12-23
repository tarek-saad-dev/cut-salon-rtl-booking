import {beforeEach,describe,expect,it,vi} from 'vitest';
const fake=vi.hoisted(()=>({get:vi.fn(),upstream:vi.fn(),
  Err:class UpstreamClubError extends Error{constructor(public status:number,public code:string){super(code);}}}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
vi.mock('@/lib/club/serverCasher',async()=>{
  const {z}=await import('zod');
  const summary=z.object({successfulReferrals:z.number(),availableRewards:z.number(),usedRewards:z.number()}).strict();
  return {
    clubCookieNames:{session:'cutclub_session'},
    casherMemberRequest:fake.upstream,
    clubReferralResponse:z.object({ok:z.literal(true),referral:z.union([
      z.object({status:z.literal('LINK_REQUIRED'),code:z.null()}).strict(),
      z.object({status:z.enum(['NOT_ACTIVATED','ACTIVE']),code:z.string().nullable(),canActivate:z.boolean(),summary}).strict(),
    ])}).strict(),
    UpstreamClubError:fake.Err,
  };
});
import {GET} from '@/app/api/club/referrals/route';
const CODE='CUT-0123456789ABCDEF01234567';
describe('member referral code BFF',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});});
  it('rejects unverified visitors with no upstream call',async()=>{
    fake.get.mockReturnValueOnce(undefined);
    expect((await GET()).status).toBe(401);
    expect(fake.upstream).not.toHaveBeenCalled();
  });
  it('forwards only the opaque session and returns the code with no-store',async()=>{
    fake.upstream.mockResolvedValueOnce({ok:true,referral:{status:'ACTIVE',code:CODE,canActivate:false,
      summary:{successfulReferrals:2,availableRewards:0,usedRewards:0}}});
    const r=await GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(fake.upstream).toHaveBeenCalledWith('/referrals',{sessionToken:'A'.repeat(43)});
    expect((await r.json()).referral.code).toBe(CODE);
  });
  it('passes on that referrals are not released yet',async()=>{
    fake.upstream.mockRejectedValueOnce(new fake.Err(503,'REFERRALS_NOT_RELEASED'));
    const r=await GET();
    expect(r.status).toBe(503);
    expect(await r.json()).toMatchObject({code:'REFERRALS_NOT_RELEASED'});
  });
  it('refuses a malformed upstream answer',async()=>{
    fake.upstream.mockResolvedValueOnce({ok:true,referral:{status:'ACTIVE',code:CODE,extra:1}});
    expect((await GET()).status).toBe(502);
  });
});
