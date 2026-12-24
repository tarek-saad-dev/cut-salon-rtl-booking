import {beforeEach,describe,expect,it,vi} from 'vitest';
const fake=vi.hoisted(()=>({get:vi.fn(),upstream:vi.fn(),
  Err:class UpstreamClubError extends Error{constructor(public status:number,public code:string){super(code);}}}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
vi.mock('@/lib/club/serverCasher',async()=>({
  clubCookieNames:{session:'cutclub_session'},casherMemberRequest:fake.upstream,UpstreamClubError:fake.Err,
  clubReferralTreeResponse:(await import('@/lib/club/clubReferralTree')).clubReferralTreeResponse,
}));
import {GET} from '@/app/api/club/referrals/tree/route';
describe('member referral tree BFF',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});});
  it('rejects unverified visitors with no upstream call',async()=>{
    fake.get.mockReturnValueOnce({value:'short'});
    expect((await GET()).status).toBe(401);
    expect(fake.upstream).not.toHaveBeenCalled();
  });
  it('forwards only the opaque session and returns the tree with no-store',async()=>{
    fake.upstream.mockResolvedValueOnce({ok:true,tree:{status:'LINK_REQUIRED'}});
    const r=await GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(fake.upstream).toHaveBeenCalledWith('/referrals/tree',{sessionToken:'A'.repeat(43)});
  });
  it('passes on that the tree is not released, and refuses a malformed answer',async()=>{
    fake.upstream.mockRejectedValueOnce(new fake.Err(503,'TREE_NOT_RELEASED'));
    expect((await GET()).status).toBe(503);
    fake.upstream.mockResolvedValueOnce({ok:true,tree:{status:'ACTIVE'}});
    expect((await GET()).status).toBe(502);
  });
});
