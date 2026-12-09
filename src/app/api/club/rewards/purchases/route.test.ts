import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({upstream:vi.fn()}));
vi.mock('@/lib/club/serverCasher',()=>({
  clubCookieNames:{session:'cutclub_session'},casherMemberRequest:mock.upstream,
  UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {GET} from './route';
import {UpstreamClubError} from '@/lib/club/serverCasher';
const token='A'.repeat(43);
const entry={itemId:15,inventoryId:4,coinsCharged:30,balanceAfter:100,createdAtUtc:'2026-12-06T12:00:00.000Z'};
const req=(query='',cookie='cutclub_session='+token,site='same-origin',requestKey?:string)=>new NextRequest('https://cutsaloon.com/api/club/rewards/purchases'+query,{headers:{cookie,'sec-fetch-site':site,...(requestKey===undefined?{}:{'x-cut-club-request-key':requestKey})}});
describe('committed purchase history BFF',()=>{
  beforeEach(()=>{vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','true');mock.upstream.mockReset();});
  afterEach(()=>vi.unstubAllEnvs());
  it('denies foreign identity, cross-site, missing cookie and disabled feature',async()=>{
    expect((await GET(req('?clientId=8'))).status).toBe(400);
    expect((await GET(req('','','cross-site'))).status).toBe(403);
    expect((await GET(req('',''))).status).toBe(401);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','');
    expect((await GET(req())).status).toBe(403);
    expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('forwards only the session and validates committed history',async()=>{
    mock.upstream.mockResolvedValue({ok:true,receipts:[entry]});
    const r=await GET(req());
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(await r.json()).toEqual({ok:true,receipts:[entry]});
    expect(mock.upstream).toHaveBeenCalledWith('/rewards/purchases',{sessionToken:token});
  });
  it('supports only a validated opaque request key, preserving read-only uncertain status',async()=>{
    const key='SAFE_REQUEST_KEY_123456789';
    const recover=()=>GET(req('','cutclub_session='+token,'same-origin',key));
    expect((await GET(req('','cutclub_session='+token,'same-origin','short'))).status).toBe(400);
    expect(mock.upstream).not.toHaveBeenCalled();
    mock.upstream.mockResolvedValueOnce({ok:true,status:'COMMITTED',receipt:entry});
    const r=await recover();
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(await r.json()).toEqual({ok:true,status:'COMMITTED',receipt:entry});
    expect(mock.upstream).toHaveBeenCalledWith('/rewards/purchases',{sessionToken:token,rewardRequestKey:key});
    mock.upstream.mockResolvedValueOnce({ok:true,status:'UNCONFIRMED'});
    expect(await (await recover()).json()).toEqual({ok:true,status:'UNCONFIRMED'});
    for(const invalid of [{ok:true,status:'FAILED'},{ok:true,status:'COMMITTED',receipt:{...entry,voucherCode:'secret'}},{ok:true,receipts:[entry]}]){
      mock.upstream.mockResolvedValueOnce(invalid);
      expect((await recover()).status).toBe(502);
    }
  });
  it('rejects leaked secrets, invalid dates and duplicate receipt identities',async()=>{
    for(const receipts of [[{...entry,voucherCode:'secret'}],[{...entry,createdAtUtc:'invalid'}],[entry,entry]]){
      mock.upstream.mockResolvedValueOnce({ok:true,receipts});
      expect((await GET(req())).status).toBe(502);
    }
    mock.upstream.mockRejectedValueOnce(new UpstreamClubError(401,'private'));
    expect(await (await GET(req())).json()).toEqual({ok:false,code:'SESSION_REQUIRED'});
  });
});
