import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({upstream:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/club/serverCasher',()=>({
  clubCookieNames:{session:'cutclub_session'},casherMemberRequest:mock.upstream,
  UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {GET,POST} from './route';
const token='A'.repeat(43),key='SAFE_REQUEST_KEY_123456789';
const req=(body?:unknown,origin='https://cutsaloon.com',cookie='cutclub_session='+token,query='')=>new NextRequest('https://cutsaloon.com/api/club/rewards/intent'+query,{
  method:body===undefined?'GET':'POST',headers:{cookie,origin,'sec-fetch-site':'same-origin','content-type':'application/json'},
  ...(body===undefined?{}:{body:JSON.stringify(body)}),
});
const prepared={status:'PENDING',requestKey:key,itemId:15,expectedCoins:30,consentExpiresAtUtc:'2026-12-07T02:00:00.000Z'};
describe('staging owner-bound reward intent BFF',()=>{
  beforeEach(()=>{vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','true');vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','true');vi.stubEnv('CUT_CLUB_PUBLIC_ORIGIN','https://cutsaloon.com');mock.upstream.mockReset();});
  afterEach(()=>vi.unstubAllEnvs());
  it('requires both flags, same-origin mutation, cookie and exact bounded fields',async()=>{
    const action={action:'prepare',itemId:15,expectedCoins:30};
    expect((await POST(req(action,'https://evil.invalid'))).status).toBe(403);
    expect((await GET(req(undefined,'https://cutsaloon.com',''))).status).toBe(401);
    expect((await GET(req(undefined,'https://cutsaloon.com','cutclub_session='+token,'?clientId=7'))).status).toBe(400);
    for(const invalid of [{...action,accountId:7},{...action,expectedCoins:0},{action:'cancel',requestKey:'short'},{action:'cancel',requestKey:'A'.repeat(1200)}])
      expect((await POST(req(invalid))).status).toBe(400);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','false');
    expect((await GET(req())).status).toBe(403);expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('reads existing intent using cookie only, prepares and acknowledges explicit actions',async()=>{
    mock.upstream.mockResolvedValueOnce({ok:true,intent:{status:'NONE'}});
    const r=await GET(req());expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');
    expect(mock.upstream).toHaveBeenCalledWith('/rewards/intent',{sessionToken:token});
    const action={action:'prepare',itemId:15,expectedCoins:30};
    mock.upstream.mockResolvedValueOnce({ok:true,intent:prepared});
    expect(await (await POST(req(action))).json()).toEqual({ok:true,intent:prepared});
    expect(mock.upstream).toHaveBeenLastCalledWith('/rewards/intent',{method:'POST',sessionToken:token,body:action});
    mock.upstream.mockResolvedValueOnce({ok:true,intent:{status:'ACKNOWLEDGED'}});
    expect((await POST(req({action:'acknowledge',requestKey:key}))).status).toBe(200);
  });
  it('rejects mismatched or secret-bearing upstream data and never infers a failed purchase',async()=>{
    const action={action:'prepare',itemId:15,expectedCoins:30};
    for(const intent of [{...prepared,expectedCoins:31},{...prepared,voucherCode:'secret'},{status:'NONE'}]){
      mock.upstream.mockResolvedValueOnce({ok:true,intent});
      expect((await POST(req(action))).status).toBe(502);
    }
    mock.upstream.mockResolvedValueOnce({ok:true,intent:{status:'ACKNOWLEDGED'}});
    expect((await POST(req({action:'cancel',requestKey:key}))).status).toBe(502);
    mock.upstream.mockRejectedValueOnce(Error('network'));
    expect(await (await GET(req())).json()).toEqual({ok:false,code:'INTENT_RESULT_UNCONFIRMED'});
  });
});
