import type { StoreProduct } from "./storeContract";

/**
 * Store search, fully on the device: Arabic letters folded (أ إ آ ا, ة ه, ى ي, no tashkeel),
 * common Arabic spellings of product words mapped to one term, and a price cap read from the
 * query ("تحت 500"). People rarely know a product's name, so a match on what it does counts.
 */
export function foldArabic(s: string): string {
  return s.toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s+/g, " ").trim();
}

const SYNONYMS: Array<[string, string[]]> = [
  ["clay", ["كلاي", "كلى", "طين"]],
  ["wax", ["واكس", "شمع", "وكس"]],
  ["pomade", ["بوماد", "بوميد", "pomade"]],
  ["gel", ["جل", "جيل", "جيلي"]],
  ["cream", ["كريم", "كريمه"]],
  ["spray", ["سبراي", "بخاخ", "اسبراي"]],
  ["powder", ["بودر", "بودره", "باودر"]],
  ["shampoo", ["شامبو", "شمبو"]],
  ["conditioner", ["بلسم"]],
  ["serum", ["سيرم", "سيروم"]],
  ["oil", ["زيت", "اويل"]],
  ["beard", ["دقن", "ذقن", "لحيه", "لحية"]],
  ["curly", ["كيرلي", "كيرلى", "مجعد"]],
  ["matte", ["مطفي", "ماط", "من غير لمعه", "بدون لمعه", "من غير لمعان"]],
  ["shine", ["لامع", "لمعه", "لمعان"]],
  ["strong", ["تثبيت", "ثبات", "يثبت", "تثبت", "قوي"]],
  ["gift", ["هديه", "هدية", "عريس"]],
  ["blade", ["شفرات", "شفره", "موس", "ماكينه"]],
];

const ATTRIBUTE_TERMS = new Set(["beard", "curly", "matte", "shine", "strong", "gift", "blade"]);

const fold = (s: string | null | undefined) => foldArabic(s ?? "");

/** Turns one query into canonical terms plus leftover words. */
export function queryTerms(q: string): { terms: Set<string>; words: string[]; maxPrice: number | null } {
  let text = fold(q);
  const terms = new Set<string>();
  let maxPrice: number | null = null;
  const cap = text.match(/(?:تحت|اقل من|under|below|<)\s*(\d{2,5})/);
  if (cap) { maxPrice = Number(cap[1]); text = text.replace(cap[0], " "); }
  for (const [term, forms] of SYNONYMS) {
    for (const f of [term, ...forms].map(fold)) {
      if (f && text.includes(f)) { terms.add(term); text = text.split(f).join(" "); }
    }
  }
  const stop = new Set(["عايز", "حاجه", "حاجة", "حاجات", "ل", "لل", "على", "في", "من", "و", "اللي", "شعري", "شعر", "منتج", "a", "the", "for", "my"]);
  const words = text.split(" ").map((w) => w.trim()).filter((w) => w.length > 1 && !stop.has(w));
  return { terms, words, maxPrice };
}

function haystack(p: StoreProduct): string {
  return fold([p.titleAr, p.titleEn, p.subtitleAr, p.subtitleEn, p.brand, p.categoryKey, p.finishKey, ...p.hairTypes].filter(Boolean).join(" "));
}

function termMatches(p: StoreProduct, term: string, hay: string): boolean {
  if (term === "beard") return p.categoryKey === "beard" || hay.includes(fold("دقن"));
  if (term === "matte") return p.finishKey === "matte" || (p.shineLevel != null && p.shineLevel <= 1);
  if (term === "shine") return p.finishKey === "shine" || (p.shineLevel != null && p.shineLevel >= 4);
  if (term === "strong") return p.holdLevel != null && p.holdLevel >= 4;
  if (term === "curly") return p.hairTypes.includes("curly") || hay.includes(fold("كيرلي"));
  if (term === "gift") return p.categoryKey === "gifts" || p.categoryKey === "kits";
  if (term === "blade") return p.categoryKey === "shaving";
  const forms = SYNONYMS.find(([t]) => t === term)?.[1] ?? [];
  return [term, ...forms].some((f) => hay.includes(fold(f)));
}

export type StoreFilters = {
  category: string | null;
  brand: string | null;
  finish: string | null;
  minHold: number | null;
  branchId: string | null;
  inStockOnly: boolean;
  sort: "featured" | "price-asc" | "price-desc";
};
export const EMPTY_FILTERS: StoreFilters = { category: null, brand: null, finish: null, minHold: null, branchId: null, inStockOnly: false, sort: "featured" };

export function filterProducts(all: StoreProduct[], q: string, f: StoreFilters): StoreProduct[] {
  const { terms, words, maxPrice } = queryTerms(q);
  const scored = all.map((p, i) => {
    const hay = haystack(p);
    let score = 0;
    // What it does (matte, strong hold, curly, beard...) must match. What it is (clay, cream...)
    // must match too, unless the query also says what it does: "cream for curly" still finds a curl product.
    const attrs = [...terms].filter((t) => ATTRIBUTE_TERMS.has(t));
    const kinds = [...terms].filter((t) => !ATTRIBUTE_TERMS.has(t));
    for (const t of attrs) { if (!termMatches(p, t, hay)) return null; score += 3; }
    const kindHits = kinds.filter((t) => termMatches(p, t, hay)).length;
    if (kinds.length && !kindHits && !attrs.length) return null;
    score += kindHits * 2;
    for (const w of words) { if (hay.includes(w)) score += 1; else if (!terms.size) return null; }
    if (maxPrice != null && (p.fromPrice ?? Infinity) > maxPrice) return null;
    if (f.category && p.categoryKey !== f.category) return null;
    if (f.brand && p.brand !== f.brand) return null;
    if (f.finish && p.finishKey !== f.finish) return null;
    if (f.minHold != null && (p.holdLevel ?? -1) < f.minHold) return null;
    const stockAt = (v: StoreProduct["variants"][number]) => (f.branchId ? v.availableByBranch[f.branchId] ?? 0 : v.availableTotal);
    if ((f.inStockOnly || f.branchId) && !p.variants.some((v) => stockAt(v) > 0)) return null;
    return { p, i, score };
  }).filter((x): x is { p: StoreProduct; i: number; score: number } => x !== null);
  const price = (p: StoreProduct) => p.fromPrice ?? Infinity;
  scored.sort((a, b) => {
    if (f.sort === "price-asc") return price(a.p) - price(b.p) || a.i - b.i;
    if (f.sort === "price-desc") return price(b.p) - price(a.p) || a.i - b.i;
    return Number(b.p.inStock) - Number(a.p.inStock) || b.score - a.score || a.i - b.i;
  });
  return scored.map((x) => x.p);
}

export function formatEgp(n: number, lang: "ar" | "en"): string {
  const v = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
  return lang === "ar" ? `${v} ج.م` : `EGP ${v}`;
}
