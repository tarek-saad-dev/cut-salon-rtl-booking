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

const box={id:50,nameAr:'صندوق المفاجأة',nameEn:'Mystery box',description:'',priceCoins:60,stockState:'available',
  expiresAfterDays:14,canAfford:true,purchaseAvailable:true,prizes:[{nameAr:'خصم 20%',kind:'DISCOUNT_PERCENT',discountPercent:20,chancePercent:60}]};
describe('casher contract with the mystery box',()=>{
  const ok=(boxes:unknown,extra:Record<string,unknown>={gemBalance:2})=>clubRewardCatalogResponse.safeParse(
    {ok:true,balance:100,purchaseEnabled:true,items:[v2],boxes,...extra}).success;
  it('accepts boxes only with rewards v2, and refuses inconsistent boxes',()=>{
    expect(ok([box])).toBe(true);
    expect(clubRewardCatalogResponse.safeParse({ok:true,balance:100,purchaseEnabled:true,items:[item],boxes:[box]}).success).toBe(false);
    expect(ok([{...box,priceCoins:0}])).toBe(false);
    expect(ok([{...box,prizes:[]}])).toBe(false);
    expect(ok([{...box,stockState:'out_of_stock',prizes:[],purchaseAvailable:false}])).toBe(true);
    expect(ok([{...box,canAfford:false}])).toBe(false);
    expect(ok([{...box,id:21}])).toBe(false);
    expect(ok([{...box,priceGems:1}])).toBe(false);
    expect(ok([{...box,prizes:[{...box.prizes[0],discountPercent:null}]}])).toBe(false);
    expect(ok([box],{gemBalance:2,purchaseEnabled:false})).toBe(false);
  });
  it('accepts a box receipt with its prize and refuses an unknown prize key',()=>{
    const r=(prize:Record<string,unknown>)=>clubRewardPurchaseResponse.safeParse({ok:true,replayed:false,receipt:{itemId:50,inventoryId:9,
      coinsCharged:60,balanceAfter:40,voucherCode:'CUT-'+'A'.repeat(40),prize}}).success;
    expect(r({itemId:32,nameAr:'خصم 50%',kind:'DISCOUNT_PERCENT',discountPercent:50})).toBe(true);
    expect(r({itemId:32,nameAr:'خصم 50%',kind:'DISCOUNT_PERCENT',discountPercent:50,voucher:'x'})).toBe(false);
  });
});
