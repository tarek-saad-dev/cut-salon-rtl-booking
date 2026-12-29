import type { StoreProduct } from "./storeContract";
import { foldArabic } from "./storeSearch";

/**
 * «CUT Match»: three taps (what you need, which kind, your budget) to a short list from the store.
 * It matches on what each product is (its category, slug and name), never on claims the product
 * page doesn't make, and it puts what's in stock first. Pure: runs on the device.
 */
export type MatchNeed = "styling" | "hair-care" | "beard" | "shaving";
export type MatchOption = { key: string; ar: string; en: string; keywords: string[] };

export const MATCH_NEEDS: Array<{ key: MatchNeed; ar: string; en: string; options: MatchOption[] }> = [
  { key: "styling", ar: "تسريحة لشعري", en: "Styling my hair", options: [
    { key: "cream", ar: "كريم خفيف", en: "A light cream", keywords: ["hair-cream", "كريم شعر"] },
    { key: "gel", ar: "جل", en: "Gel", keywords: ["gel", "جل"] },
    { key: "curly", ar: "شعري كيرلي", en: "My hair is curly", keywords: ["curly", "كيرلي"] },
  ] },
  { key: "hair-care", ar: "عناية بشعري", en: "Hair care", options: [
    { key: "daily", ar: "شامبو للغسيل اليومي", en: "Daily shampoo", keywords: ["shampoo", "شامبو"] },
    { key: "soft", ar: "بلسم أو حمام كريم", en: "Conditioner or mask", keywords: ["conditioner", "mask", "بلسم", "حمام كريم"] },
    { key: "serum", ar: "سيرم للشعر", en: "Hair serum", keywords: ["hair-serum", "argan-serum", "caviar-serum", "سيرم شعر"] },
    { key: "roots", ar: "شعري بيقع أو خفيف", en: "Thinning hair", keywords: ["root-activator", "بصيلات"] },
  ] },
  { key: "beard", ar: "دقني", en: "My beard", options: [] },
  { key: "shaving", ar: "الحلاقة في البيت", en: "Shaving at home", options: [
    { key: "razor", ar: "ماكينة بشفرات بتتغير", en: "A razor with refills", keywords: ["-razor", "blades", "شفرات"] },
    { key: "disposable", ar: "ماكينات استخدام مرة", en: "Disposable razors", keywords: ["fixed", "rider", "blue-sky", "triple-true"] },
    { key: "foam", ar: "فوم وجل بعد الحلاقة", en: "Foam and after-shave", keywords: ["foam", "after-shave", "فوم", "بعد الحلاقه"] },
  ] },
];

export const MATCH_BUDGETS: Array<{ max: number | null; ar: string; en: string }> = [
  { max: 200, ar: "لحد 200 ج.م", en: "Up to EGP 200" },
  { max: 400, ar: "لحد 400 ج.م", en: "Up to EGP 400" },
  { max: null, ar: "مش فارقة", en: "Any price" },
];

export type MatchAnswers = { need: MatchNeed; option: string | null; budget: number | null };
export type MatchResult = { products: StoreProduct[]; overBudget: boolean };

const hayOf = (p: StoreProduct) => foldArabic([p.slug, p.titleAr, p.titleEn, p.subtitleAr, p.subtitleEn].filter(Boolean).join(" "));

export function cutMatch(all: StoreProduct[], a: MatchAnswers, limit = 3): MatchResult {
  const need = MATCH_NEEDS.find((n) => n.key === a.need);
  if (!need) return { products: [], overBudget: false };
  const inNeed = all.filter((p) => p.categoryKey === a.need || (a.need === "beard" && hayOf(p).includes(foldArabic("دقن"))));
  const option = need.options.find((o) => o.key === a.option);
  const scored = inNeed.map((p, i) => {
    const hay = hayOf(p);
    const hits = option ? option.keywords.filter((k) => hay.includes(foldArabic(k))).length : 0;
    return { p, i, hits };
  });
  const hitting = option ? scored.filter((x) => x.hits > 0) : scored;
  const pool = hitting.length ? hitting : scored;
  const rank = (xs: typeof pool) => [...xs].sort((x, y) => Number(y.p.inStock) - Number(x.p.inStock) || y.hits - x.hits
    || (x.p.fromPrice ?? Infinity) - (y.p.fromPrice ?? Infinity) || x.i - y.i);
  const inBudget = a.budget == null ? pool : pool.filter((x) => (x.p.fromPrice ?? Infinity) <= a.budget!);
  if (inBudget.length) return { products: rank(inBudget).slice(0, limit).map((x) => x.p), overBudget: false };
  // Nothing under the budget: show the cheapest that fit, and say so.
  const cheapest = [...pool].sort((x, y) => (x.p.fromPrice ?? Infinity) - (y.p.fromPrice ?? Infinity) || x.i - y.i);
  return { products: cheapest.slice(0, limit).map((x) => x.p), overBudget: pool.length > 0 };
}
