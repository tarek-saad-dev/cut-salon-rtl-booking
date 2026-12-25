/**
 * Small helpers for the services step: Arabic-friendly search and Arabic
 * names for categories that only have an English name in the catalog.
 */

const AR_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

/** Lower-case and fold Arabic letter variants so "احلاقه" finds "حلاقة". */
export function normalizeSearchText(input: string | null | undefined): string {
  return (input ?? "")
    .toLowerCase()
    .replace(AR_DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when every word of the query appears in one of the texts. */
export function matchesServiceQuery(query: string, texts: Array<string | null | undefined>): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const hay = normalizeSearchText(texts.filter(Boolean).join(" "));
  return q.split(" ").every((word) => hay.includes(word));
}

/** Arabic names for catalog categories that were entered in English only. */
const CATEGORY_AR_FALLBACK: Record<string, string> = {
  "hair protein": "بروتين الشعر",
  "waxing & threading": "شمع وفتلة",
  "waxing and threading": "شمع وفتلة",
  relaxation: "استرخاء ومساج",
  "groom home visit": "العريس في البيت",
  "groom packages": "باكدجات العريس",
  skincare: "العناية بالبشرة",
  "skin care": "العناية بالبشرة",
  "hair cut": "قص الشعر",
  "beard cut": "خدمات اللحية",
};

const HAS_ARABIC = /[\u0600-\u06FF]/;

/** Arabic label for a category; falls back to a known translation for English-only names. */
export function arabicCategoryLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || HAS_ARABIC.test(trimmed)) return trimmed;
  return CATEGORY_AR_FALLBACK[trimmed.toLowerCase()] ?? trimmed;
}
