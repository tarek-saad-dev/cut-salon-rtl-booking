/** Labels for the CUT CLUB reward store: price in coins and/or gems, what the voucher gives, why it cannot be bought. */
export type Reward={
  id:number;nameAr:string;nameEn:string;description:string;priceCoins:number;
  serviceId:number|null;stockState:"available"|"out_of_stock";
  expiresAfterDays:number|null;canAfford:boolean|null;
  serviceMappingReady:boolean;purchaseAvailable:boolean;
  /** Rewards v2, present only while the cashier system has it switched on. */
  kind?:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent?:number|null;priceGems?:number;canAffordGems?:boolean|null;
};
export type Catalog={ok:true;balance:number|null;purchaseEnabled:boolean;items:Reward[];gemBalance?:number|null};
export type Bought={nameAr:string;coinsCharged:number;balanceAfter:number;voucherCode:string;expiresAfterDays:number|null;
  gemsCharged:number;gemsAfter:number|null};
export const gemsOf=(item:Reward)=>item.priceGems??0;
export function gemsWord(n:number){return n===1?"جوهرة":n===2?"جوهرتين":n<=10?"جواهر":"جوهرة";}
/** The price as the member reads it: coins, gems or both. */
export function priceLabel(item:Reward){
  const parts:string[]=[];
  if(item.priceCoins>0)parts.push(coins(item.priceCoins)+" CC");
  if(gemsOf(item)>0)parts.push(coins(gemsOf(item))+" "+gemsWord(gemsOf(item)));
  return parts.join(" + ");
}
/** What the voucher gives at the salon. */
export function effectLabel(item:Reward){
  if(item.kind==="DISCOUNT_PERCENT"&&typeof item.discountPercent==="number")return `خصم ${item.discountPercent}% على الخدمة`;
  return "الخدمة مجانًا";
}
export function reasonFor(item:Reward,balance:number|null,gemBalance?:number|null){
  if(item.stockState==="out_of_stock")return "خلصت حاليًا";
  if(balance!==null&&balance<item.priceCoins)return "رصيدك أقل من سعر المكافأة";
  if(gemsOf(item)>0&&typeof gemBalance==="number"&&gemBalance<gemsOf(item))return "جواهرك أقل من سعر المكافأة";
  return "مش متاحة للشراء دلوقتي";
}
export function coins(n:number){return new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(n);}
