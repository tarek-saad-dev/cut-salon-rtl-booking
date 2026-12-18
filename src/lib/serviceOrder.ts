/**
 * Stable order inside a price category (developer file item 12):
 * Argan → Caviar → Organic, then short → medium → long. Services without these
 * markers keep the API order (Array.prototype.sort is stable).
 */
const PRODUCT_RANK: readonly [RegExp, number][] = [
  [/argan|أرجان|ارجان/i, 0],
  [/caviar|كافيار/i, 1],
  [/organic|عضوي/i, 2],
];
const LENGTH_RANK: readonly [RegExp, number][] = [
  [/short|قصير/i, 0],
  [/medium|mid\b|وسط|متوسط/i, 1],
  [/long|طويل/i, 2],
];

function rank(text: string, table: readonly [RegExp, number][]): number | null {
  for (const [pattern, value] of table) if (pattern.test(text)) return value;
  return null;
}

type Named = { nameAr?: string | null; nameEn?: string | null; name?: string | null };
const label = (service: Named) => [service.nameAr, service.nameEn, service.name].filter(Boolean).join(" ");

/**
 * Services that carry a product or length marker are re-sorted among the slots they already
 * occupy; every other service stays exactly where the API put it.
 */
export function orderCatalogServices<T extends Named>(services: readonly T[]): T[] {
  const ranked = services.flatMap((service, index) => {
    const text = label(service);
    const product = rank(text, PRODUCT_RANK), length = rank(text, LENGTH_RANK);
    return product === null && length === null ? [] : [{ service, index, product: product ?? 99, length: length ?? 99 }];
  });
  if (ranked.length < 2) return [...services];
  const slots = ranked.map(entry => entry.index);
  const sorted = [...ranked].sort((a, b) => a.product - b.product || a.length - b.length || a.index - b.index);
  const result = [...services];
  slots.forEach((slot, i) => { result[slot] = sorted[i].service; });
  return result;
}
