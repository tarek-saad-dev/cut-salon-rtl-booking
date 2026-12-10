// @vitest-environment node
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
const fake=vi.hoisted(()=>({get:vi.fn(),fetch:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
// Use the real BFF, upstream transport and Zod schemas. Only the cookie source
// and HTTP response are synthetic; no external request or actual credentials.
import {GET,POST} from '@/app/api/club/rewards/route';
import {clubCookieNames} from '@/lib/club/serverCasher';
const token='A'.repeat(43),key='fixture-only-'.padEnd(40,'x');
const item={id:17,nameAr:'عناية بالبشرة',nameEn:'Skin Care',description:'',
  priceCoins:80,serviceId:11,stockState:'available',expiresAfterDays:30,
  canAfford:true,serviceMappingReady:true,purchaseAvailable:false};
const catalog={ok:true,balance:85.25,purchaseEnabled:false,items:[item]};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
describe('private reward storefront BFF (real contracts and transport)',()=>{
  beforeEach(()=>{
    vi.stubEnv('CUT_CLUB_WEBSITE_AUTH_ENABLED','true');
    vi.stubEnv('CUT_CLUB_CASHER_ORIGIN','https://casher-fixture.invalid');
    vi.stubEnv('CUT_CLUB_BFF_SHARED_KEY',key);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','false');
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','false');
    fake.get.mockReset().mockReturnValue({value:token});
    fake.fetch.mockReset();vi.stubGlobal('fetch',fake.fetch);
  });
  afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
  it('rejects missing or malformed cookies with no upstream request',async()=>{
    fake.get.mockReturnValueOnce(undefined).mockReturnValueOnce({value:'short'});
    expect((await GET()).status).toBe(401);
    expect((await GET()).status).toBe(401);
    expect(fake.fetch).not.toHaveBeenCalled();
    expect(fake.get).toHaveBeenCalledWith(clubCookieNames.session);
  });
  it('forwards only the opaque session and returns the real read-only catalog shape',async()=>{
    fake.fetch.mockResolvedValueOnce(json(catalog));
    const r=await GET();
    expect(r.status).toBe(200);expect(await r.json()).toEqual(catalog);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
    expect(fake.fetch).toHaveBeenCalledTimes(1);
    const [url,init]=fake.fetch.mock.calls[0];
    expect(url).toBe('https://casher-fixture.invalid/api/public/cut-club/rewards');
    expect(init).toMatchObject({method:'GET',cache:'no-store',redirect:'error',headers:{
      Authorization:'Bearer '+key,Accept:'application/json','X-Cut-Club-Session':token}});
    expect(init.body).toBeUndefined();
    expect(Object.keys(init.headers).sort()).toEqual(['Accept','Authorization','X-Cut-Club-Session'].sort());
  });
  it('accepts review-required nullable balances without enabling purchase',async()=>{
    const unlinked={...catalog,balance:null,items:[{...item,canAfford:null,serviceId:null,serviceMappingReady:false}]};
    fake.fetch.mockResolvedValueOnce(json(unlinked));
    const r=await GET();expect(r.status).toBe(200);expect(await r.json()).toEqual(unlinked);
  });
  it.each([
    {...catalog,balance:-1},
    {...catalog,items:[{...item,priceCoins:-1}]},
    {...catalog,items:[{...item,stockState:'unknown'}]},
    {...catalog,items:[{...item,purchaseAvailable:true}]},
    {...catalog,items:[{...item,clientId:70}]},
    {...catalog,items:Array.from({length:5},()=>item)},
    {...catalog,items:[{...item,id:19}]},
    {...catalog,items:[item,item]},
    {...catalog,items:[{...item,serviceId:9}]},
    {...catalog,items:[{...item,serviceMappingReady:false}]},
    {...catalog,items:[{...item,serviceId:null}]},
    {...catalog,items:[{...item,canAfford:false}]},
    {...catalog,balance:null},
    {...catalog,balance:1},
    {...catalog,balance:85.251},
    {...catalog,balance:Number.MAX_SAFE_INTEGER},
    {...catalog,items:[{...item,priceCoins:80.001}]},
    {...catalog,items:[{...item,priceCoins:Number.MAX_SAFE_INTEGER,canAfford:false}]},
    {...catalog,items:[{...item,expiresAfterDays:Number.MAX_SAFE_INTEGER+1}]},
  ])('rejects malformed or unexpected upstream catalog evidence',async invalid=>{
    fake.fetch.mockResolvedValueOnce(json(invalid));
    const r=await GET();expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ok:false,code:'UPSTREAM_INVALID'});
  });
  it('accepts all approved mappings, zero-priced read-only items and unavailable stock',async()=>{
    const valid={...catalog,balance:0,items:[
      {...item,id:15,serviceId:39,priceCoins:0,canAfford:true},
      {...item,id:16,serviceId:22,canAfford:false,stockState:'out_of_stock'},
      {...item,id:17,serviceId:11,canAfford:false},
      {...item,id:18,serviceId:9,canAfford:false},
    ]};
    fake.fetch.mockResolvedValueOnce(json(valid));
    const r=await GET();expect(r.status).toBe(200);expect(await r.json()).toEqual(valid);
  });
  it('requires both staging flags and rejects contradictory purchase eligibility',async()=>{
    const ready={...catalog,purchaseEnabled:true,items:[{...item,purchaseAvailable:true}]};
    fake.fetch.mockImplementation(async()=>json(ready));
    expect((await GET()).status).toBe(502);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED','true');
    expect((await GET()).status).toBe(502);
    vi.stubEnv('CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED','true');
    const r=await GET();expect(r.status).toBe(200);expect(await r.json()).toEqual(ready);
    fake.fetch.mockImplementation(async()=>json({...ready,balance:1}));
    expect((await GET()).status).toBe(502);
  });
  it('propagates revoked sessions and fails unavailable upstream closed',async()=>{
    fake.fetch.mockResolvedValueOnce(json({ok:false,code:'SESSION_REQUIRED'},401))
      .mockRejectedValueOnce(Error('fixture unavailable'));
    const revoked=await GET();expect(revoked.status).toBe(401);
    expect(await revoked.json()).toEqual({ok:false,code:'SESSION_REQUIRED'});
    const unavailable=await GET();expect(unavailable.status).toBe(503);
    expect(await unavailable.json()).toEqual({ok:false,code:'CUT_CLUB_UNAVAILABLE'});
  });
  it('never permits a browser purchase write',async()=>{
    const r=await POST();expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'});
    expect(fake.fetch).not.toHaveBeenCalled();
  });
});
