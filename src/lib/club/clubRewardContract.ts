import { z } from 'zod';

/** CUT CLUB reward store as casher sends it. Strict: an unknown key from casher is refused. */
export const clubRewardCatalogResponse=z.object({
  ok:z.literal(true),balance:z.number().finite().nonnegative().nullable(),
  purchaseEnabled:z.boolean(),
  // Rewards v2 (sent by casher only while switched on): gems the member can spend.
  gemBalance:z.number().int().nonnegative().safe().nullable().optional(),
  items:z.array(z.object({
    id:z.number().int().positive(),
    nameAr:z.string().max(100),nameEn:z.string().max(100),
    description:z.string().max(350),
    priceCoins:z.number().finite().nonnegative(),
    serviceId:z.number().int().positive().nullable(),
    stockState:z.enum(['available','out_of_stock']),
    expiresAfterDays:z.number().int().positive().nullable(),
    canAfford:z.boolean().nullable(),serviceMappingReady:z.boolean(),
    purchaseAvailable:z.boolean(),
    // Rewards v2: a free service or a whole-percent discount on one service, priced in coins, gems or both.
    kind:z.enum(['FREE_SERVICE','DISCOUNT_PERCENT']).optional(),
    discountPercent:z.number().int().min(1).max(99).nullable().optional(),
    priceGems:z.number().int().min(0).max(1000).optional(),
    canAffordGems:z.boolean().nullable().optional(),
  }).strict()).max(24),
}).strict().refine(
  // Casher offers a purchase only when purchase is switched on for this member.
  c=>c.purchaseEnabled||c.items.every(i=>!i.purchaseAvailable),
  {message:'purchaseAvailable without purchaseEnabled'},
).refine(
  // v2 keys come all together or not at all, and a discount always says its percent.
  c=>c.items.every(i=>{
    const v2=i.kind!==undefined;
    if(v2!==(c.gemBalance!==undefined))return false;
    if(!v2)return i.discountPercent===undefined&&i.priceGems===undefined&&i.canAffordGems===undefined;
    return i.priceGems!==undefined&&i.canAffordGems!==undefined&&
      (i.kind==='DISCOUNT_PERCENT'?typeof i.discountPercent==='number':i.discountPercent===null);
  }),
  {message:'inconsistent rewards v2 fields'},
);
export type CasherRewardCatalog=Omit<z.infer<typeof clubRewardCatalogResponse>,'ok'>;
export const clubRewardPurchaseResponse=z.object({
  ok:z.literal(true),replayed:z.boolean(),
  receipt:z.object({
    itemId:z.number().int().positive(),inventoryId:z.number().int().positive(),
    coinsCharged:z.number().finite().nonnegative(),balanceAfter:z.number().finite().nonnegative(),
    voucherCode:z.string().regex(/^CUT-[A-F0-9]{40}$/),
    // Rewards v2: present when the reward cost gems (gemsAfter only on a fresh purchase).
    gemsCharged:z.number().int().positive().max(1000).optional(),
    gemsAfter:z.number().int().nonnegative().safe().optional(),
  }).strict().refine(r=>r.coinsCharged>0||(r.gemsCharged??0)>0,{message:'nothing charged'}),
}).strict();
