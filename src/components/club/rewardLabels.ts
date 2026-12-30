/** Labels for the CUT CLUB reward store: price in coins and/or gems, what the voucher gives, why it cannot be bought. */
export type Reward={
  id:number;nameAr:string;nameEn:string;description:string;priceCoins:number;
  serviceId:number|null;stockState:"available"|"out_of_stock";
  expiresAfterDays:number|null;canAfford:boolean|null;
  serviceMappingReady:boolean;purchaseAvailable:boolean;
  /** Rewards v2, present only while the cashier system has it switched on. */
  kind?:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent?:number|null;priceGems?:number;canAffordGems?:boolean|null;
};
/** CUT CLUB mystery box, present only while the cashier system has it switched on. Coins only. */
export type BoxPrize={nameAr:string;kind:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent:number|null;chancePercent:number};
export type MysteryBox={id:number;nameAr:string;nameEn:string;description:string;priceCoins:number;
  stockState:"available"|"out_of_stock";expiresAfterDays:number|null;canAfford:boolean|null;purchaseAvailable:boolean;prizes:BoxPrize[]};
export type Catalog={ok:true;balance:number|null;purchaseEnabled:boolean;items:Reward[];gemBalance?:number|null;boxes?:MysteryBox[]};
export type BoxResult={boxNameAr:string;boxNameEn?:string|null;prizeNameAr:string;kind:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent:number|null;
  coinsCharged:number;balanceAfter:number;voucherCode:string};
/** What a box prize gives, in a few words. */
export function prizeEffect(p:{kind:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent:number|null}, lang:"ar"|"en"="ar"){
  if(lang === "en") return p.kind === "DISCOUNT_PERCENT" && typeof p.discountPercent === "number" ? `${p.discountPercent}% off` : "Free";
  return p.kind==="DISCOUNT_PERCENT"&&typeof p.discountPercent==="number"?`خصم ${p.discountPercent}%`:"مجانًا";
}
/** A chance as the member reads it: "أقل من 1%" rather than 0.4%. */
export function chanceLabel(n:number,lang:"ar"|"en"="ar"){if(lang === "en") return n>0&&n<1?"Less than 1%":`${new Intl.NumberFormat("en-GB",{maximumFractionDigits:1}).format(n)}%`;return n>0&&n<1?"أقل من 1%":`${new Intl.NumberFormat("ar-EG",{maximumFractionDigits:1}).format(n)}%`;}
export type Bought={nameAr:string;nameEn?:string|null;coinsCharged:number;balanceAfter:number;voucherCode:string;expiresAfterDays:number|null;
  gemsCharged:number;gemsAfter:number|null};
export const gemsOf=(item:Reward)=>item.priceGems??0;
export function gemsWord(n:number,lang:"ar"|"en"="ar"){if(lang === "en") return n===1?"gem":"gems";return n===1?"جوهرة":n===2?"جوهرتين":n<=10?"جواهر":"جوهرة";}
/** The price as the member reads it: coins, gems or both. */
export function priceLabel(item:Reward,lang:"ar"|"en"="ar"){
  const parts:string[]=[];
  if(item.priceCoins>0)parts.push(coins(item.priceCoins,lang)+" CC");
  if(gemsOf(item)>0)parts.push(coins(gemsOf(item),lang)+" "+gemsWord(gemsOf(item),lang));
  return parts.join(" + ");
}
/** What the voucher gives at the salon. */
export function effectLabel(item:Reward,lang:"ar"|"en"="ar"){
  if(lang === "en") return item.kind === "DISCOUNT_PERCENT" && typeof item.discountPercent === "number" ? `${item.discountPercent}% off the service` : "Free service";
  if(item.kind==="DISCOUNT_PERCENT"&&typeof item.discountPercent==="number")return `خصم ${item.discountPercent}% على الخدمة`;
  return "الخدمة مجانًا";
}
export function reasonFor(item:Reward,balance:number|null,gemBalance?:number|null,lang:"ar"|"en"="ar"){
  if(lang === "en") return item.stockState === "out_of_stock" ? "Sold out" : balance !== null && balance < item.priceCoins ? "Not enough coins" : gemsOf(item)>0&&typeof gemBalance==="number"&&gemBalance<gemsOf(item) ? "Not enough gems" : "Unavailable to buy";
  if(item.stockState==="out_of_stock")return "خلصت حاليًا";
  if(balance!==null&&balance<item.priceCoins)return "رصيدك أقل من سعر المكافأة";
  if(gemsOf(item)>0&&typeof gemBalance==="number"&&gemBalance<gemsOf(item))return "جواهرك أقل من سعر المكافأة";
  return "مش متاحة للشراء دلوقتي";
}
export function coins(n:number,lang:"ar"|"en"="ar"){return new Intl.NumberFormat(lang === "en" ? "en-GB" : "ar-EG",{maximumFractionDigits:2}).format(n);}
