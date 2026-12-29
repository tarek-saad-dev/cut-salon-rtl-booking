import { z } from "zod";

/** What the cashier's store API returns. Parsed strictly so a changed upstream never renders half-data. */
const level = z.number().int().min(0).max(5).nullable();
const branchStock = z.record(z.string().regex(/^\d{1,6}$/), z.number().int().nonnegative());

export const storeVariant = z.object({
  variantId: z.number().int().positive(),
  proId: z.number().int().positive(),
  sizeLabelAr: z.string().max(60).nullable(),
  sizeLabelEn: z.string().max(60).nullable(),
  sizeMl: z.number().positive().nullable(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().nullable(),
  pricePer100Ml: z.number().positive().nullable(),
  isDefault: z.boolean(),
  maxPerOrder: z.number().int().min(1).max(50),
  availableByBranch: branchStock,
  availableTotal: z.number().int().nonnegative(),
}).strict();

const productBase = {
  productId: z.number().int().positive(),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  titleAr: z.string().min(1).max(200),
  titleEn: z.string().max(200).nullable(),
  subtitleAr: z.string().max(300).nullable(),
  subtitleEn: z.string().max(300).nullable(),
  brand: z.string().max(100).nullable(),
  categoryKey: z.string().max(40),
  holdLevel: level,
  shineLevel: level,
  washEase: level,
  finishKey: z.string().max(30).nullable(),
  hairTypes: z.array(z.string().max(40)).max(20),
  imageUrl: z.string().url().max(1000).nullable(),
  variants: z.array(storeVariant).min(1).max(20),
  inStock: z.boolean(),
  fromPrice: z.number().positive().nullable(),
};

export const storeProduct = z.object(productBase).strict();
export const storeProductDetail = z.object({
  ...productBase,
  descriptionAr: z.string().max(8000).nullable(),
  descriptionEn: z.string().max(8000).nullable(),
  howToUseAr: z.string().max(4000).nullable(),
  howToUseEn: z.string().max(4000).nullable(),
  suitsAr: z.string().max(400).nullable(),
  notForAr: z.string().max(400).nullable(),
  media: z.array(z.object({
    kind: z.enum(["IMAGE", "VIDEO"]), url: z.string().url().max(1000),
    altAr: z.string().max(200).nullable(), altEn: z.string().max(200).nullable(),
  }).strict()).max(12),
}).strict();

export const storeListResponse = z.object({
  ok: z.literal(true), branchIds: z.array(z.number().int().positive()).max(10), products: z.array(storeProduct).max(500),
}).strict();
export const storeDetailResponse = z.object({
  ok: z.literal(true), branchIds: z.array(z.number().int().positive()).max(10), product: storeProductDetail,
}).strict();

/** Each barber's recommended store products («ترشيحات الحلاقين»). */
export const barberPicksResponse = z.object({
  ok: z.literal(true),
  barbers: z.array(z.object({
    empId: z.number().int().positive(), name: z.string().min(1).max(100),
    picks: z.array(z.object({ product: storeProduct, noteAr: z.string().max(300).nullable() }).strict()).max(12),
  }).strict()).max(50),
}).strict();

/** The signed-in member's last visit with the store products the barber used («آخر زيارة»). */
export const lastVisitResponse = z.object({
  ok: z.literal(true),
  visit: z.object({
    visitDate: z.string().max(10), invId: z.number().int().nonnegative(),
    branchName: z.string().max(100).nullable(), barberName: z.string().max(100).nullable(),
    services: z.array(z.string().max(200)).max(6), products: z.array(storeProduct).max(8),
    usedNotInStore: z.array(z.string().max(200)).max(8), tipAr: z.string().max(400).nullable(),
    trials: z.array(z.object({ trialId: z.number().int().positive(), product: storeProduct }).strict()).max(20),
  }).strict().nullable(),
}).strict();

export const trialResponse = z.object({ ok: z.literal(true), trialId: z.number().int().positive(), created: z.boolean() }).strict();

export type StoreProduct = z.infer<typeof storeProduct>;
export type BarberPicks = z.infer<typeof barberPicksResponse>["barbers"];
export type LastVisit = NonNullable<z.infer<typeof lastVisitResponse>["visit"]>;
export type StoreProductDetail = z.infer<typeof storeProductDetail>;
export type StoreVariant = z.infer<typeof storeVariant>;

/** Store categories, in the order the shop shows them. Keys match the cashier. */
export const STORE_CATEGORIES = [
  { key: "styling", ar: "تصفيف", en: "Styling" },
  { key: "hair-care", ar: "عناية بالشعر", en: "Hair care" },
  { key: "beard", ar: "الدقن", en: "Beard" },
  { key: "shaving", ar: "الحلاقة", en: "Shaving" },
  { key: "body", ar: "الجسم", en: "Body" },
  { key: "tools", ar: "أدوات", en: "Tools" },
  { key: "kits", ar: "مجموعات", en: "Kits" },
  { key: "gifts", ar: "هدايا", en: "Gifts" },
] as const;

export const STORE_FINISHES: Record<string, { ar: string; en: string }> = {
  matte: { ar: "مطفي", en: "Matte" },
  natural: { ar: "طبيعي", en: "Natural" },
  shine: { ar: "لامع", en: "Shine" },
};

export const STORE_BRANCHES: Record<string, { ar: string; en: string }> = {
  "1": { ar: "جليم", en: "Gleem" },
  "3": { ar: "كامب شيزار", en: "Camp Caesar" },
};
