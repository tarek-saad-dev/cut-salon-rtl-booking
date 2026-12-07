import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
vi.mock('server-only',()=>({}));
const mock=vi.hoisted(()=>({upstream:vi.fn()}));
vi.mock('@/lib/club/serverCasher',()=>({
  clubCookieNames:{session:'cutclub_session'},casherMemberRequest:mock.upstream,
  UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {POST} from './route';
import {UpstreamClubError} from '@/lib/club/serverCasher';

const token='A'.repeat(43);
const body={itemId:15,expectedCoins:30,idempotencyKey:'SAFE_PURCHASE_REQUEST_12345'};
const receipt={ok:true,replayed:false,receipt:{itemId:15,inventoryId:1,coinsCharged:30,balanceAfter:70,voucherCode:'CUT-'+'A'.repeat(40)}};
function req(data:unknown=body,opts:{origin?:string;cookie?:string;site?:string;length?:string}={}){
  return new NextRequest('https://cutsaloon.com/api/club/rewards/purchase',{method:'POST',
    headers:{'content-type':'application/json',origin:opts.origin??'https://cutsaloon.com',
      cookie:opts.cookie??'cutclub_session='+token,
      ...(opts.site?{'sec-fetch-site':opts.site}:{}),...(opts.length?{'content-length':opts.length}:{})},
    body:JSON.stringify(data)});
}
describe('staged purchase BFF boundary',()=>{
  beforeEach(()=>{vi.stubEnv('CUT_CLUB_PUBLIC_ORIGIN','https://cutsaloon.com');vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','true');vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','true');mock.upstream.mockReset();});
  afterEach(()=>vi.unstubAllEnvs());
  it('is disabled by default, including when cookie is valid',async()=>{
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','');
    expect((await POST(req())).status).toBe(403);
    expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('requires the durable intent flag independently',async()=>{
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','false');
    expect((await POST(req())).status).toBe(403);
    expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('rejects foreign origin, cross-site and missing session before forwarding',async()=>{
    expect((await POST(req(body,{origin:'https://evil.test'}))).status).toBe(403);
    expect((await POST(req(body,{site:'cross-site'}))).status).toBe(403);
    expect((await POST(req(body,{cookie:''}))).status).toBe(401);
    expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('rejects extra identity and pricing fields, bad amount, invalid key and oversized bodies',async()=>{
    for(const data of [{...body,clientId:7},{...body,branchId:1},{...body,priceCoins:1},{...body,expectedCoins:0},{...body,expectedCoins:30.001},{...body,idempotencyKey:'short'},{...body,extra:'x'.repeat(2000)}]){
      expect((await POST(req(data))).status).toBe(400);
    }
    expect((await POST(req(body,{length:'2048'}))).status).toBe(400);
    expect(mock.upstream).not.toHaveBeenCalled();
  });
  it('forwards exact consent/key and opaque session; returns only validated receipt with private headers',async()=>{
    mock.upstream.mockResolvedValue(receipt);
    const r=await POST(req());
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.headers.get('x-robots-tag')).toBe('noindex');
    expect(await r.json()).toEqual(receipt);
    expect(mock.upstream).toHaveBeenCalledWith('/rewards/purchase',{method:'POST',body,sessionToken:token});
  });
  it('passes through same-key replay and rejects wrong item, amount or extra receipt fields',async()=>{
    mock.upstream.mockResolvedValueOnce({...receipt,replayed:true});
    expect(await (await POST(req())).json()).toEqual({...receipt,replayed:true});
    for(const bad of [{...receipt,receipt:{...receipt.receipt,itemId:16}},{...receipt,receipt:{...receipt.receipt,coinsCharged:31}},{...receipt,receipt:{...receipt.receipt,clientId:7}}]){
      mock.upstream.mockResolvedValueOnce(bad);
      expect(await (await POST(req())).json()).toEqual({ok:false,code:'PURCHASE_RESULT_UNCONFIRMED'});
    }
  });
  it('never leaks upstream errors and distinguishes uncertain result from rejection',async()=>{
    mock.upstream.mockRejectedValueOnce(Error('internal SQL'));
    expect(await (await POST(req())).json()).toEqual({ok:false,code:'PURCHASE_RESULT_UNCONFIRMED'});
    mock.upstream.mockRejectedValueOnce(new UpstreamClubError(409,'private details'));
    expect(await (await POST(req())).json()).toEqual({ok:false,code:'REWARD_PURCHASE_UNAVAILABLE'});
  });
});
