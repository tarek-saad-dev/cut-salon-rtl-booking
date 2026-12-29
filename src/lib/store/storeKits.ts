import type { StoreProduct, StoreVariant } from "./storeContract";

/**
 * Ready kits («مجموعات جاهزة»): products that go together, added to the cart in one tap.
 * No kit price or discount: each item keeps its own cashier price, and the total is their sum.
 * A kit shows only when every one of its products is published and in stock somewhere.
 */
export type KitDef = { key: string; ar: string; en: string; slugs: string[] };

export const READY_KITS: KitDef[] = [
  { key: "lord-shave", ar: "طقم الحلاقة من لورد", en: "Lord shaving set", slugs: ["lord-horse-razor", "lord-shaving-foam", "lord-cool-after-shave-gel"] },
  { key: "onix-argan", ar: "روتين أونيكس بالأرجان", en: "ONIX argan routine", slugs: ["onix-argan-shampoo", "onix-argan-conditioner", "onix-argan-hair-mask"] },
  { key: "onix-caviar", ar: "روتين أونيكس بالكافيار", en: "ONIX caviar routine", slugs: ["onix-caviar-shampoo", "onix-caviar-conditioner", "onix-caviar-serum"] },
  { key: "locken", ar: "روتين لوكن", en: "Locken routine", slugs: ["locken-shampoo", "locken-conditioner", "locken-hair-gel"] },
];

/** The variant a kit adds: the default one if it's in stock, else the first in stock. */
export function kitVariant(p: StoreProduct): StoreVariant | null {
  const d = p.variants.find((v) => v.isDefault);
  if (d && d.availableTotal > 0) return d;
  return p.variants.find((v) => v.availableTotal > 0) ?? null;
}

export type ReadyKit = { kit: KitDef; items: Array<{ product: StoreProduct; variant: StoreVariant }>; total: number };

export function readyKits(all: StoreProduct[], defs: KitDef[] = READY_KITS): ReadyKit[] {
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const out: ReadyKit[] = [];
  for (const kit of defs) {
    const items = kit.slugs.map((s) => bySlug.get(s)).map((p) => (p ? { product: p, variant: kitVariant(p) } : null));
    if (items.some((x) => !x || !x.variant)) continue;
    const ok = items as Array<{ product: StoreProduct; variant: StoreVariant }>;
    out.push({ kit, items: ok, total: Math.round(ok.reduce((s, x) => s + x.variant.price, 0) * 100) / 100 });
  }
  return out;
}
