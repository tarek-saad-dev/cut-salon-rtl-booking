import { z } from 'zod';

const rewardKind=z.enum(['FREE_SERVICE','DISCOUNT_PERCENT']);
/** CUT CLUB mystery box (sent by casher only while switched on): coins only, prizes shown with their chance. */
const mysteryBox=z.object({
  id:z.number().int().positive(),
  nameAr:z.string().max(100),nameEn:z.string().max(100),description:z.string().max(350),
  priceCoins:z.number().finite().positive(),
  stockState:z.enum(['available','out_of_stock']),
  expiresAfterDays:z.number().int().positive().nullable(),
  canAfford:z.boolean().nullable(),purchaseAvailable:z.boolean(),
  prizes:z.array(z.object({
    nameAr:z.string().max(100),kind:rewardKind,
    discountPercent:z.number().int().min(1).max(99).nullable(),
    chancePercent:z.number().finite().min(0).max(100),
  }).strict().refine(p=>p.kind==='DISCOUNT_PERCENT'?p.discountPercent!==null:p.discountPercent===null,{message:'prize percent'})).max(12),
}).strict().refine(b=>b.stockState==='out_of_stock'||b.prizes.length>0,{message:'box with nothing to win'})
  .refine(b=>!b.purchaseAvailable||(b.stockState==='available'&&b.canAfford===true),{message:'box offered while not buyable'});
export type MysteryBoxOffer=z.infer<typeof mysteryBox>;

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
  boxes:z.array(mysteryBox).max(6).optional(),
}).strict().refine(
  // Casher offers a purchase only when purchase is switched on for this member.
  c=>c.purchaseEnabled||(c.items.every(i=>!i.purchaseAvailable)&&(c.boxes??[]).every(b=>!b.purchaseAvailable)),
  {message:'purchaseAvailable without purchaseEnabled'},
).refine(
  // The box needs rewards v2, so boxes never come without the gem balance, and ids never repeat.
  c=>c.boxes===undefined||(c.gemBalance!==undefined&&
    new Set([...c.items.map(i=>i.id),...c.boxes.map(b=>b.id)]).size===c.items.length+c.boxes.length),
  {message:'boxes without rewards v2'},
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
    // Mystery box: the prize that came out; the voucher is for this reward.
    prize:z.object({
      itemId:z.number().int().positive(),nameAr:z.string().max(100),kind:rewardKind,
      discountPercent:z.number().int().min(1).max(99).nullable(),
    }).strict().optional(),
  }).strict().refine(r=>r.coinsCharged>0||(r.gemsCharged??0)>0,{message:'nothing charged'}),
}).strict();
