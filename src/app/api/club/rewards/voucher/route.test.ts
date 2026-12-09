import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({upstream:vi.fn()}));
vi.mock('@/lib/club/serverCasher',()=>({clubCookieNames:{session:'cutclub_session'},casherMemberRequest:mock.upstream,
  UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}}}));
import {GET} from './route';
const token='A'.repeat(43);
const req=(id='4',cookie='cutclub_session='+token,site='same-origin',query='')=>new NextRequest('https://cutsaloon.com/api/club/rewards/voucher'+query,{
  headers:{cookie,'sec-fetch-site':site,'x-cut-club-inventory-id':id},
});
describe('private explicit voucher reveal BFF',()=>{
  beforeEach(()=>{vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','true');vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','true');mock.upstream.mockReset();});
  afterEach(()=>vi.unstubAllEnvs());
  it('denies invalid scope, missing cookie and disabled gate before upstream',async()=>{
    expect((await GET(req('4','','same-origin'))).status).toBe(401);
    expect((await GET(req('4','cutclub_session='+token,'cross-site'))).status).toBe(403);
    expect((await GET(req('0'))).status).toBe(400);
    expect((await GET(req('2147483648'))).status).toBe(400);
    expect((await GET(req('4','cutclub_session='+token,'same-origin','?customerId=1'))).status).toBe(400);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','false');
    expect((await GET(req())).status).toBe(403);expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('validates returned inventory id, exact response and no-store',async()=>{
    const voucher={inventoryId:4,voucherCode:'CUT-'+'A'.repeat(40)};
    mock.upstream.mockResolvedValueOnce({ok:true,voucher});
    const r=await GET(req());expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');
    expect(await r.json()).toEqual({ok:true,voucher});
    expect(mock.upstream).toHaveBeenCalledWith('/rewards/voucher',{sessionToken:token,rewardInventoryId:4});
    mock.upstream.mockResolvedValueOnce({ok:true,voucher:{...voucher,inventoryId:5}});
    expect((await GET(req())).status).toBe(502);
    mock.upstream.mockResolvedValueOnce({ok:true,voucher:{...voucher,accountId:'foreign'}});
    expect((await GET(req())).status).toBe(502);
  });
});
