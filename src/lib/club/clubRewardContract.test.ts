import {describe,expect,it} from 'vitest';
import {clubRewardCatalogResponse,clubRewardPurchaseResponse} from './clubRewardContract';
import {clubGems} from './clubGems';

const item={id:21,nameAr:'خصم',nameEn:'Discount',description:'',priceCoins:90,serviceId:9,stockState:'available',
  expiresAfterDays:30,canAfford:true,serviceMappingReady:true,purchaseAvailable:true};
const v2={...item,kind:'DISCOUNT_PERCENT',discountPercent:50,priceGems:0,canAffordGems:true};
describe('casher contract with rewards v2',()=>{
  it('still accepts today\'s catalog with no v2 keys',()=>{
    expect(clubRewardCatalogResponse.safeParse({ok:true,balance:100,purchaseEnabled:true,items:[item]}).success).toBe(true);
  });
  it('accepts a v2 catalog and refuses mixed or inconsistent v2 fields',()=>{
    const ok=(items:unknown[],extra:Record<string,unknown>={gemBalance:2})=>clubRewardCatalogResponse.safeParse({ok:true,balance:100,purchaseEnabled:true,items,...extra}).success;
    expect(ok([v2])).toBe(true);
    expect(ok([{...v2,kind:'FREE_SERVICE',discountPercent:null,priceCoins:0,priceGems:2}])).toBe(true);
    expect(ok([v2],{})).toBe(false);
    expect(ok([item])).toBe(false);
    expect(ok([{...v2,discountPercent:null}])).toBe(false);
    expect(ok([{...v2,discountPercent:100}])).toBe(false);
    expect(ok([{...v2,priceGems:1.5}])).toBe(false);
    expect(ok([{...v2,kind:'MYSTERY_BOX'}])).toBe(false);
  });
  it('accepts a gems receipt and refuses one that charged nothing',()=>{
    const r=(receipt:Record<string,unknown>)=>clubRewardPurchaseResponse.safeParse({ok:true,replayed:false,receipt:{itemId:23,inventoryId:9,
      balanceAfter:10,voucherCode:'CUT-'+'A'.repeat(40),...receipt}}).success;
    expect(r({coinsCharged:30})).toBe(true);
    expect(r({coinsCharged:0,gemsCharged:2,gemsAfter:1})).toBe(true);
    expect(r({coinsCharged:0})).toBe(false);
    expect(r({coinsCharged:0,gemsCharged:0})).toBe(false);
  });
  it('accepts gems left to spend in the wallet, never above gems earned',()=>{
    const g={balance:3,tierCode:'SILVER',tierName:'فضي',nextTier:{code:'GOLD',name:'ذهبي',gemsNeeded:7},history:[]};
    expect(clubGems.safeParse(g).success).toBe(true);
    expect(clubGems.safeParse({...g,available:1}).success).toBe(true);
    expect(clubGems.safeParse({...g,available:4}).success).toBe(false);
  });
});
