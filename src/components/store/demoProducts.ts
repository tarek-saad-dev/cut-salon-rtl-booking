import type { StoreProductDetail } from "@/lib/store/storeContract";

/** Sample products for the owner's preview only (/store/preview). Not real stock or prices. */
const base = (o: Partial<StoreProductDetail> & Pick<StoreProductDetail, "productId" | "slug" | "titleAr">): StoreProductDetail => ({
  titleEn: null, subtitleAr: null, subtitleEn: null, brand: null, categoryKey: "styling", holdLevel: null, shineLevel: null,
  washEase: null, finishKey: null, hairTypes: [], imageUrl: null, inStock: true, fromPrice: null, descriptionAr: null,
  descriptionEn: null, howToUseAr: null, howToUseEn: null, suitsAr: null, notForAr: null, media: [],
  variants: [], ...o,
});
const variant = (variantId: number, price: number, stock: [number, number], o: Partial<StoreProductDetail["variants"][number]> = {}) => ({
  variantId, proId: variantId + 1000, sizeLabelAr: null, sizeLabelEn: null, sizeMl: null, price, compareAtPrice: null,
  pricePer100Ml: null, isDefault: false, maxPerOrder: 5, availableByBranch: { "1": stock[0], "3": stock[1] },
  availableTotal: stock[0] + stock[1], ...o,
});

export const DEMO_STORE: StoreProductDetail[] = [
  base({ productId: 1, slug: "matte-clay", titleAr: "ماط كلاي", titleEn: "Matte Clay", subtitleAr: "ثبات قوي وشكل طبيعي من غير لمعة", brand: "CUT",
    holdLevel: 4, shineLevel: 1, washEase: 4, finishKey: "matte", hairTypes: ["short", "medium", "straight", "wavy"], fromPrice: 350,
    descriptionAr: "كلاي مطفي بيدي الشعر حجم وقوام وبيفضل ثابت طول اليوم.", howToUseAr: "خد كمية صغيرة قد حبة الحمص، افركها بين إيديك لحد ما تدفى، ووزعها على شعر ناشف من الجذور للأطراف.",
    suitsAr: "شعرك قصير أو متوسط وعايز شكل طبيعي مطفي.", notForAr: "شعرك طويل جدًا أو عايز لمعة واضحة.",
    variants: [variant(11, 350, [2, 5], { sizeLabelAr: "100 مل", sizeLabelEn: "100 ml", sizeMl: 100, pricePer100Ml: 350, isDefault: true }),
      variant(12, 480, [0, 2], { sizeLabelAr: "150 مل", sizeLabelEn: "150 ml", sizeMl: 150, pricePer100Ml: 320 })] }),
  base({ productId: 2, slug: "lord-hair-cream", titleAr: "كريم شعر لورد للرجال 150 مللي", brand: "Lord", holdLevel: 2, shineLevel: 3, finishKey: "natural", fromPrice: 187.5,
    variants: [variant(21, 187.5, [4, 3], { isDefault: true, sizeMl: 150, pricePer100Ml: 125 })] }),
  base({ productId: 3, slug: "curly-blob", titleAr: "بلوب كيرلي", subtitleAr: "تحديد للكيرلي من غير هيشان", hairTypes: ["curly"], holdLevel: 2, shineLevel: 2, fromPrice: 120,
    variants: [variant(31, 120, [1, 0], { isDefault: true })] }),
  base({ productId: 4, slug: "beard-growth-serum", titleAr: "سيرم نمو الدقن", brand: "Go", categoryKey: "beard", fromPrice: 500,
    variants: [variant(41, 500, [3, 1], { isDefault: true })] }),
  base({ productId: 5, slug: "onix-argan-shampoo", titleAr: "شامبو أرجان أونكس", brand: "ONIX", categoryKey: "hair-care", fromPrice: 370,
    variants: [variant(51, 370, [2, 2], { isDefault: true, compareAtPrice: 420 })] }),
  base({ productId: 6, slug: "lord-cool-gel", titleAr: "لورد كول جيل بعد الحلاقة", brand: "Lord", categoryKey: "shaving", fromPrice: 250, inStock: false,
    variants: [variant(61, 250, [0, 0], { isDefault: true })] }),
];
