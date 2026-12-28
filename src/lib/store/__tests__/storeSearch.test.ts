import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, filterProducts, foldArabic, queryTerms } from "../storeSearch";
import { storeListResponse, type StoreProduct } from "../storeContract";

const v = (id: number, price: number, stock: Record<string, number>) => ({
  variantId: id, proId: id + 100, sizeLabelAr: null, sizeLabelEn: null, sizeMl: 100, price, compareAtPrice: null,
  pricePer100Ml: price, isDefault: true, maxPerOrder: 5, availableByBranch: stock,
  availableTotal: Object.values(stock).reduce((a, b) => a + b, 0),
});
const p = (over: Partial<StoreProduct> & { slug: string; titleAr: string }): StoreProduct => ({
  productId: over.slug.length, titleEn: null, subtitleAr: null, subtitleEn: null, brand: null, categoryKey: "styling",
  holdLevel: null, shineLevel: null, washEase: null, finishKey: null, hairTypes: [], imageUrl: null,
  variants: [v(1, 200, { "1": 2, "3": 0 })], inStock: true, fromPrice: 200, ...over,
});
const all = [
  p({ slug: "matte-clay", titleAr: "ماط كلاي", holdLevel: 4, shineLevel: 1, finishKey: "matte", fromPrice: 350, variants: [v(1, 350, { "1": 0, "3": 3 })] }),
  p({ slug: "shine-pomade", titleAr: "بوماد لامع", holdLevel: 3, shineLevel: 5, finishKey: "shine", fromPrice: 300 }),
  p({ slug: "curly-cream", titleAr: "بلوب كيرلي", hairTypes: ["curly"], fromPrice: 120 }),
  p({ slug: "beard-oil", titleAr: "زيت الدقن", categoryKey: "beard", fromPrice: 450 }),
  p({ slug: "beard-serum", titleAr: "سيرم نمو الدقن", categoryKey: "beard", fromPrice: 600, inStock: false, variants: [v(2, 600, { "1": 0, "3": 0 })] }),
];
const find = (q: string, f = EMPTY_FILTERS) => filterProducts(all, q, f).map((x) => x.slug);

describe("store search", () => {
  it("folds Arabic spellings", () => {
    expect(foldArabic("إكسسوارات لحيـــة")).toBe(foldArabic("اكسسوارات لحيه"));
    expect(queryTerms("حاجة للدقن تحت ٥٠٠").maxPrice).toBe(500);
  });
  it("understands what people type instead of product names", () => {
    expect(find("عايز حاجة تثبت شعري من غير لمعة")).toEqual(["matte-clay"]);
    expect(find("كريم للكيرلي")).toEqual(["curly-cream"]);
    expect(find("حاجة للدقن تحت 500")).toEqual(["beard-oil"]);
    expect(find("لحية")).toEqual(["beard-oil", "beard-serum"]);
    expect(find("")).toEqual(["matte-clay", "shine-pomade", "curly-cream", "beard-oil", "beard-serum"]);
  });
  it("filters by branch stock, finish and price order", () => {
    expect(find("", { ...EMPTY_FILTERS, branchId: "1" })).toEqual(["shine-pomade", "curly-cream", "beard-oil"]);
    expect(find("", { ...EMPTY_FILTERS, finish: "matte" })).toEqual(["matte-clay"]);
    expect(find("", { ...EMPTY_FILTERS, category: "beard", sort: "price-asc" })).toEqual(["beard-oil", "beard-serum"]);
  });
});

describe("store contract", () => {
  it("accepts the cashier shape and refuses extra or broken fields", () => {
    const ok = { ok: true, branchIds: [1, 3], products: [all[0]] };
    expect(storeListResponse.safeParse(ok).success).toBe(true);
    expect(storeListResponse.safeParse({ ...ok, products: [{ ...all[0], secret: 1 }] }).success).toBe(false);
    expect(storeListResponse.safeParse({ ...ok, products: [{ ...all[0], slug: "Bad Slug" }] }).success).toBe(false);
  });
});
