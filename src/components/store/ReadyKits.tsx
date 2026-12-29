"use client";
import Link from "next/link";
import { useState } from "react";
import type { StoreProduct } from "@/lib/store/storeContract";
import { addToCart } from "@/lib/store/storeCart";
import { readyKits } from "@/lib/store/storeKits";
import { formatEgp } from "@/lib/store/storeSearch";
import { pick, type Lang } from "./storeUi";

/** «مجموعات جاهزة»: a few products that go together, added to the cart in one tap at their own prices. */
export default function ReadyKits({ products, lang, hrefPattern, cartHref, cartEnabled }: { products: StoreProduct[]; lang: Lang; hrefPattern: string; cartHref: string; cartEnabled: boolean }) {
  const ar = lang === "ar";
  const kits = readyKits(products);
  const [added, setAdded] = useState<string | null>(null);
  if (!kits.length) return null;
  return (
    <section className="px-5 pt-8 md:px-10" data-testid="ready-kits"><div className="mx-auto max-w-6xl">
      <h2 className="text-xl font-black text-cut-ivory">{ar ? "مجموعات جاهزة" : "Ready kits"}</h2>
      <div className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        {kits.map(({ kit, items, total }) => (
          <div key={kit.key} className="flex w-72 shrink-0 snap-start flex-col rounded-2xl border border-cut-ivory/10 bg-cut-espresso p-4 md:w-auto">
            <h3 className="text-base font-black text-cut-ivory">{kit[lang]}</h3>
            <ul className="mt-3 flex-1 space-y-2">
              {items.map(({ product, variant }) => (
                <li key={product.productId} className="flex items-center justify-between gap-3 text-sm">
                  <Link href={hrefPattern.replace("{slug}", product.slug)} className="font-bold text-cut-ivory hover:underline">{pick(lang, product.titleAr, product.titleEn)}</Link>
                  <span className="shrink-0 text-cut-ivory/85">{formatEgp(variant.price, lang)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center justify-between border-t border-cut-ivory/10 pt-3 text-sm font-bold">
              <span className="text-cut-ivory/85">{ar ? "الإجمالي" : "Total"}</span><span className="text-base font-black text-cut-ivory">{formatEgp(total, lang)}</span>
            </p>
            {cartEnabled ? (added === kit.key ? (
              <Link href={cartHref} className="mt-3 flex h-12 items-center justify-center rounded-xl border border-cut-gold font-black text-cut-ivory">{ar ? "اتضافوا، روح للسلة" : "Added, go to cart"}</Link>
            ) : (
              <button type="button" onClick={() => { for (const x of items) addToCart({ variantId: x.variant.variantId, qty: 1, slug: x.product.slug }, x.variant.maxPerOrder); setAdded(kit.key); }}
                className="mt-3 h-12 rounded-xl bg-cut-gold font-black text-cut-black">{ar ? "ضيف الكل للسلة" : "Add all to cart"}</button>
            )) : null}
          </div>
        ))}
      </div>
    </div></section>
  );
}
