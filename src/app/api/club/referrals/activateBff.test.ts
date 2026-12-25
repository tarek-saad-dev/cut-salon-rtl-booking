import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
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
import {POST} from '@/app/api/club/referrals/route';
const CODE='CUT-0123456789ABCDEF01234567';
const req=(origin:string|null)=>new NextRequest('http://localhost:3000/api/club/referrals',
  {method:'POST',headers:origin?{origin}:{}});
describe('member referral code activation BFF',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});});
  it('refuses a cross-site request with no upstream call',async()=>{
    expect((await POST(req('https://evil.example'))).status).toBe(403);
    expect((await POST(req(null))).status).toBe(403);
    expect(fake.upstream).not.toHaveBeenCalled();
  });
  it('refuses a visitor without a session',async()=>{
    fake.get.mockReturnValueOnce(undefined);
    expect((await POST(req('http://localhost:3000'))).status).toBe(401);
    expect(fake.upstream).not.toHaveBeenCalled();
  });
  it('asks the cashier system to create the code from the session alone and returns it',async()=>{
    fake.upstream.mockResolvedValueOnce({ok:true,referral:{status:'ACTIVE',code:CODE,canActivate:false,
      summary:{successfulReferrals:0,availableRewards:0,usedRewards:0}}});
    const r=await POST(req('http://localhost:3000'));
    expect(r.status).toBe(200);
    expect(fake.upstream).toHaveBeenCalledWith('/referrals',{method:'POST',sessionToken:'A'.repeat(43)});
    expect((await r.json()).referral.code).toBe(CODE);
  });
  it('passes on that activation is off or that a paid visit is needed',async()=>{
    fake.upstream.mockRejectedValueOnce(new fake.Err(503,'REFERRAL_ACTIVATION_DISABLED'));
    expect((await POST(req('http://localhost:3000'))).status).toBe(503);
    fake.upstream.mockRejectedValueOnce(new fake.Err(409,'PAID_VISIT_REQUIRED'));
    const r=await POST(req('http://localhost:3000'));
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({code:'PAID_VISIT_REQUIRED'});
  });
});
