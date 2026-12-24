import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const fake=vi.hoisted(()=>({get:vi.fn(),upstream:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:fake.get})}));
vi.mock('@/lib/club/serverCasher',()=>({
  clubCookieNames:{session:'cutclub_session'},casherMemberRequest:fake.upstream,
  clubRewardPurchaseResponse:{safeParse:(v:{ok?:unknown;receipt?:{voucherCode?:unknown}}|null)=>({success:!!v&&v.ok===true&&typeof v.receipt?.voucherCode==='string',data:v})},
  UpstreamClubError:class UpstreamClubError extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {POST} from '@/app/api/club/rewards/purchase/route';
import {UpstreamClubError} from '@/lib/club/serverCasher';
const origin='http://localhost:3000';
const post=(body:unknown,headers:Record<string,string>={})=>POST(new NextRequest(origin+'/api/club/rewards/purchase',{
  method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)}));
const valid={itemId:15,expectedCoins:30,idempotencyKey:'0f8c3a9e-7d41-4f0b-9a55-2c6e1b7d9a10'};
const receipt={ok:true,replayed:false,receipt:{itemId:15,inventoryId:9,coinsCharged:30,balanceAfter:220,voucherCode:'CUT-'+'C'.repeat(40)}};
describe('reward purchase BFF',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});delete process.env.CUT_CLUB_PUBLIC_ORIGIN;});
  it('forwards only the member session and the three purchase fields',async()=>{
    fake.upstream.mockResolvedValueOnce(receipt);
    const r=await post(valid);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(await r.json()).toEqual({ok:true,replayed:false,itemId:15,coinsCharged:30,balanceAfter:220,voucherCode:'CUT-'+'C'.repeat(40)});
    expect(fake.upstream).toHaveBeenCalledWith('/rewards/purchase',{method:'POST',sessionToken:'A'.repeat(43),body:valid});
  });
  it('refuses cross-site posts, missing sessions and extra or bad fields before casher',async()=>{
    expect((await post(valid,{origin:'https://evil.example'})).status).toBe(403);
    expect((await post(valid,{'content-type':'text/plain'})).status).toBe(403);
    fake.get.mockReturnValueOnce(undefined);
    expect((await post(valid)).status).toBe(401);
    for(const body of [{...valid,clientId:7},{...valid,expectedCoins:0},{...valid,expectedCoins:1.001},{...valid,itemId:'15'},{...valid,idempotencyKey:'x'},[]]){
      expect((await post(body)).status).toBe(400);
    }
    expect(fake.upstream).not.toHaveBeenCalled();
  });
  it('passes a refusal through as 409 and hides other failures',async()=>{
    fake.upstream.mockRejectedValueOnce(new UpstreamClubError(409,'REWARD_PURCHASE_UNAVAILABLE'));
    expect((await post(valid)).status).toBe(409);
    fake.upstream.mockRejectedValueOnce(new UpstreamClubError(500,'BOOM'));
    const r=await post(valid);
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ok:false,code:'CUT_CLUB_UNAVAILABLE'});
    fake.upstream.mockResolvedValueOnce({ok:true,receipt:{}});
    expect((await post(valid)).status).toBe(502);
  });
});

describe('reward purchase BFF with rewards v2',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});delete process.env.CUT_CLUB_PUBLIC_ORIGIN;});
  it('forwards the agreed gems price and returns what was charged',async()=>{
    const body={itemId:23,expectedCoins:0,expectedGems:2,idempotencyKey:'0f8c3a9e-7d41-4f0b-9a55-2c6e1b7d9a11'};
    fake.upstream.mockResolvedValueOnce({ok:true,replayed:false,receipt:{itemId:23,inventoryId:9,coinsCharged:0,balanceAfter:220,
      voucherCode:'CUT-'+'C'.repeat(40),gemsCharged:2,gemsAfter:1}});
    const r=await post(body);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({coinsCharged:0,gemsCharged:2,gemsAfter:1});
    expect(fake.upstream).toHaveBeenCalledWith('/rewards/purchase',{method:'POST',sessionToken:'A'.repeat(43),body});
  });
  it('refuses a free, fractional or zero gems price before casher',async()=>{
    for(const body of [{...valid,expectedCoins:0},{...valid,expectedGems:0},{...valid,expectedGems:1.5},{...valid,expectedGems:'1'},
      {...valid,expectedGems:1001},{...valid,expectedCoins:-1,expectedGems:1}]){
      expect((await post(body)).status).toBe(400);
    }
    expect(fake.upstream).not.toHaveBeenCalled();
  });
});
describe('reward purchase BFF with the mystery box',()=>{
  beforeEach(()=>{fake.get.mockReset();fake.upstream.mockReset();fake.get.mockReturnValue({value:'A'.repeat(43)});delete process.env.CUT_CLUB_PUBLIC_ORIGIN;});
  it('opens a box with the same coins-only body and returns the prize that came out',async()=>{
    const body={itemId:50,expectedCoins:60,idempotencyKey:'0f8c3a9e-7d41-4f0b-9a55-2c6e1b7d9a12'};
    const prize={itemId:32,nameAr:'خصم 50% على الفيد',kind:'DISCOUNT_PERCENT',discountPercent:50};
    fake.upstream.mockResolvedValueOnce({ok:true,replayed:false,receipt:{itemId:50,inventoryId:9,coinsCharged:60,balanceAfter:190,
      voucherCode:'CUT-'+'C'.repeat(40),prize}});
    const r=await post(body);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({itemId:50,coinsCharged:60,balanceAfter:190,prize});
    expect(fake.upstream).toHaveBeenCalledWith('/rewards/purchase',{method:'POST',sessionToken:'A'.repeat(43),body});
  });
  it('sends no prize key for an ordinary reward',async()=>{
    fake.upstream.mockResolvedValueOnce(receipt);
    expect(await (await post(valid)).json()).not.toHaveProperty('prize');
  });
});
