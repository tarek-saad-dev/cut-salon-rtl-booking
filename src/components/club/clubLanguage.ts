'use client';
import { useOptionalLanguage } from '@/context/LanguageContext';
export type ClubLanguage = 'ar' | 'en';
export const pickClubText = (lang: ClubLanguage, ar: string, en: string) => lang === 'en' ? en : ar;
export function useClubLanguage() {
  const lang = useOptionalLanguage()?.lang ?? 'ar';
  return {lang, dir: lang === 'ar' ? 'rtl' as const : 'ltr' as const,
    t: (ar: string, en: string) => pickClubText(lang,ar,en),
    locale: lang === 'ar' ? 'ar-EG' : 'en-GB'};
}
export function localizedRewardName(lang: ClubLanguage,item: {nameAr:string;nameEn?:string|null}) {
  return lang === 'en' ? item.nameEn?.trim() || localizedClubLabel(lang,item.nameAr) : item.nameAr;
}

/** Only documented catalog terms are translated when older API rows lack nameEn.
 * Preserve unknown custom names instead of misrepresenting the reward. */
const terms: Record<string,string> = {
  "الفيد": "Fade",
  "شعر ودقن": "Hair and beard",
  "بروتين أرجان أونكس شعر قصير": "Short-hair Argan Onix protein",
  // Exact terms emitted by Casher's member wallet and approved reward catalog.
  "نقاط من زيارة": "Coins earned from a visit",
  "إضافة نقاط": "Coins added",
  "خصم نقاط": "Coins deducted",
  "عكس فاتورة": "Invoice reversed",
  "استبدال مكافأة": "Reward redeemed",
  "شراء مكافأة": "Reward purchased",
  "مكافأة إحالة": "Referral reward",
  "مكافأة شجرة الإحالة": "Referral tree reward",
  "سحب مكافأة شجرة": "Referral tree reward reversal",
  "حركة نقاط": "Coin activity",
  "مكافأة CUT CLUB": "CUT CLUB reward",
  "خصم 20% على حلاقة الشعر": "20% off a haircut",
  "خصم 20% على الشعر والدقن": "20% off hair and beard",
  "خصم 25% على الشعر والدقن": "25% off hair and beard",
  "خصم 50% على حلاقة الشعر": "50% off a haircut",
  "خصم 50% على الشعر والدقن": "50% off hair and beard",
  "شعر ودقن مجانًا": "Free hair and beard",
  "خصم 30% على بروتين أرجان أونكس شعر قصير": "30% off short-hair Argan Onix protein",
  "خصم 50% على بروتين أرجان أونكس شعر قصير": "50% off short-hair Argan Onix protein",
  "بروتين أرجان أونكس شعر قصير مجانًا": "Free short-hair Argan Onix protein",
  "خصم 20% على الفيد": "20% off a fade",
  "خصم 50% على الفيد": "50% off a fade",
  "بروتين مجانًا": "Free protein",
  "افتح الصندوق بالكوينز، وكل مرة بتكسب خصم أو خدمة.": "Open with coins. Every box wins a discount or service.",
  "جايزة من صندوق المفاجأة": "Mystery box prize",
  'صندوق المفاجأة':'Mystery box', 'حلاقة الشعر':'Haircut', 'الحلاقة':'Haircut', 'الشعر':'Hair',
  'الشعر والدقن':'Hair & beard', 'الشعر والذقن':'Hair & beard', 'شعر وذقن':'Hair & beard', 'قص شعر وذقن':'Hair & beard',
  'بروتين شعر قصير':'Short hair protein treatment', 'بروتين':'Protein treatment', 'فوطة ساخنة':'Hot towel',
  'نقاط انتهت صلاحيتها':'Expired coins','صاحبك جه بكودك':'Friend visited with your code',
  'صاحب جه بكودك ودفع أول فاتورة':'Friend paid their first bill using your code',
  'صانع شبكة':'Network builder','سفير CUT':'CUT ambassador','أسطورة CUT':'CUT legend',
  'بداية التجربة':'Getting started','3 جواهر':'3 gems','10 جواهر':'10 gems',
  'جليم':'Gleem','كامب شيزار':'Camp Caesar',
};
export function localizedClubLabel(lang: ClubLanguage,value: string) {
  if(lang !== 'en') return value;
  if(Object.prototype.hasOwnProperty.call(terms,value)) return terms[value];
  const discount=/^خصم\s*(\d+)\s*[%٪]\s*على\s+(.+)$/.exec(value.trim());
  if(discount && Object.prototype.hasOwnProperty.call(terms,discount[2])) return `${discount[1]}% off ${terms[discount[2]]}`;
  const free=/^(.+?)\s+مجان[ًااً]*$/.exec(value.trim());
  if(free && Object.prototype.hasOwnProperty.call(terms,free[1])) return `Free ${terms[free[1]]}`;
  const expiry=/^صالحة\s+(\d+)\s+يوم$/.exec(value.trim());
  if(expiry) return `Valid for ${expiry[1]} days`;
  return value;
}

/** These are fixed membership tiers, not a translation of arbitrary customer or admin copy. */
export function localizedClubTierName(lang: ClubLanguage, code: string, sourceName: string) {
  switch(code) {
    case 'GUEST': return pickClubText(lang,'ضيف','Guest');
    case 'SILVER': return pickClubText(lang,'فضي','Silver');
    case 'GOLD': return pickClubText(lang,'ذهبي','Gold');
    default: return sourceName;
  }
}
