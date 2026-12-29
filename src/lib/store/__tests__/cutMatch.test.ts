import { describe, expect, it } from "vitest";
import { cutMatch } from "../cutMatch";
import { readyKits } from "../storeKits";
import type { StoreProduct } from "../storeContract";

const v = (id: number, price: number, stock: number, isDefault = true) => ({
  variantId: id, proId: id + 100, sizeLabelAr: null, sizeLabelEn: null, sizeMl: null, price, compareAtPrice: null,
  pricePer100Ml: null, isDefault, maxPerOrder: 5, availableByBranch: { "1": stock, "3": 0 }, availableTotal: stock,
});
let n = 0;
const p = (slug: string, categoryKey: string, price: number, stock = 3, titleAr = slug): StoreProduct => ({
  productId: ++n, slug, titleAr, titleEn: null, subtitleAr: null, subtitleEn: null, brand: null, categoryKey,
  holdLevel: null, shineLevel: null, washEase: null, finishKey: null, hairTypes: [], imageUrl: null,
  variants: [v(n, price, stock)], inStock: stock > 0, fromPrice: price,
});
const all = [
  p("lord-men-hair-cream", "styling", 150), p("locken-hair-gel", "styling", 120), p("blob-curly-cream", "styling", 260),
  p("onix-argan-shampoo", "hair-care", 300), p("onix-argan-conditioner", "hair-care", 320), p("onix-argan-hair-mask", "hair-care", 350, 0),
  p("locken-hair-root-activator", "hair-care", 380), p("go-beard-growth-serum", "beard", 450),
  p("lord-horse-razor", "shaving", 250), p("lord-shaving-foam", "shaving", 200), p("lord-cool-after-shave-gel", "shaving", 180),
  p("lord-fixed-10", "shaving", 90),
];
const slugs = (r: { products: StoreProduct[] }) => r.products.map((x) => x.slug);

describe("CUT Match", () => {
  it("matches on what the product is", () => {
    expect(slugs(cutMatch(all, { need: "styling", option: "curly", budget: null }))).toEqual(["blob-curly-cream"]);
    expect(slugs(cutMatch(all, { need: "hair-care", option: "roots", budget: null }))).toEqual(["locken-hair-root-activator"]);
    expect(slugs(cutMatch(all, { need: "shaving", option: "disposable", budget: null }))).toEqual(["lord-fixed-10"]);
    expect(slugs(cutMatch(all, { need: "beard", option: null, budget: null }))).toEqual(["go-beard-growth-serum"]);
  });
  it("puts what's in stock first", () => {
    expect(slugs(cutMatch(all, { need: "hair-care", option: "soft", budget: null }))).toEqual(["onix-argan-conditioner", "onix-argan-hair-mask"]);
  });
  it("keeps to the budget, and says so when nothing fits", () => {
    expect(slugs(cutMatch(all, { need: "shaving", option: "foam", budget: 200 }))).toEqual(["lord-cool-after-shave-gel", "lord-shaving-foam"]);
    const r = cutMatch(all, { need: "beard", option: null, budget: 200 });
    expect(r.overBudget).toBe(true);
    expect(slugs(r)).toEqual(["go-beard-growth-serum"]);
  });
  it("falls back to the whole need when no product fits the kind", () => {
    expect(cutMatch(all, { need: "hair-care", option: "serum", budget: null }).products.length).toBe(3);
  });
});

describe("ready kits", () => {
  it("shows a kit only when every item is in stock, at the items' own prices", () => {
    const kits = readyKits(all);
    expect(kits.map((k) => k.kit.key)).toEqual(["lord-shave"]);
    expect(kits[0].total).toBe(630);
  });
  it("adds an in-stock size when the default is sold out", () => {
    const two = { ...p("lord-shaving-foam", "shaving", 200), variants: [v(90, 200, 0), v(91, 120, 2, false)] };
    const kits = readyKits([...all.filter((x) => x.slug !== "lord-shaving-foam"), two]);
    expect(kits[0].items[1].variant.variantId).toBe(91);
    expect(kits[0].total).toBe(550);
  });
});
