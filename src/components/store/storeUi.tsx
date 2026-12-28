"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { STORE_BRANCHES, type StoreProduct, type StoreVariant } from "@/lib/store/storeContract";
import { formatEgp } from "@/lib/store/storeSearch";
import { cartCount, readCart } from "@/lib/store/storeCart";

export type Lang = "ar" | "en";
export const pick = (lang: Lang, ar: string | null | undefined, en: string | null | undefined) => (lang === "en" ? en || ar : ar || en) ?? "";

/** Five dots for hold, shine or wash-out. Filled dots are ivory on the dark page, so they read clearly. */
export function LevelDots({ value, label }: { value: number | null; label: string }) {
  if (value == null) return null;
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm font-bold text-cut-ivory">{label}</span>
      <span className="flex gap-1.5" role="img" aria-label={`${label} ${value} / 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-2.5 w-2.5 rounded-full ${i <= value ? "bg-cut-ivory" : "border border-cut-ivory/40"}`} />
        ))}
      </span>
    </div>
  );
}

export function Price({ variant, lang, big }: { variant: Pick<StoreVariant, "price" | "compareAtPrice">; lang: Lang; big?: boolean }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className={`font-black text-cut-ivory ${big ? "text-2xl" : "text-base"}`}>{formatEgp(variant.price, lang)}</span>
      {variant.compareAtPrice ? (
        <s className="text-sm font-bold text-cut-ivory/60">{formatEgp(variant.compareAtPrice, lang)}</s>
      ) : null}
    </span>
  );
}

export function branchName(id: string, lang: Lang) {
  const b = STORE_BRANCHES[id];
  return b ? b[lang] : id;
}

export function StockLine({ variant, lang }: { variant: StoreVariant; lang: Lang }) {
  const entries = Object.entries(variant.availableByBranch);
  return (
    <ul className="space-y-1.5">
      {entries.map(([id, qty]) => (
        <li key={id} className="flex items-center justify-between gap-3 text-sm">
          <span className="font-bold text-cut-ivory">{branchName(id, lang)}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${qty > 0 ? "bg-[#1f3b27] text-[#d7f5dd]" : "bg-cut-ivory/10 text-cut-ivory/75"}`}>
            {qty > 2 ? (lang === "ar" ? "متوفر" : "In stock") : qty > 0 ? (lang === "ar" ? `آخر ${qty}` : `Last ${qty}`) : (lang === "ar" ? "مش متوفر" : "Out of stock")}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ProductCard({ p, lang, href }: { p: StoreProduct; lang: Lang; href: string }) {
  const v = p.variants.find((x) => x.isDefault) ?? p.variants[0];
  return (
    <Link href={href} className="group flex flex-col overflow-hidden rounded-2xl border border-cut-ivory/10 bg-cut-espresso transition hover:border-cut-gold/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cut-gold">
      <div className="relative aspect-square bg-[#16110f]">
        {p.imageUrl ? (
          <img src={p.imageUrl} alt={pick(lang, p.titleAr, p.titleEn)} loading="lazy" className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full items-center justify-center font-brand text-3xl tracking-widest text-cut-ivory/25">CUT</div>
        )}
        {!p.inStock ? (
          <span className="absolute start-3 top-3 rounded-full bg-cut-black/85 px-2.5 py-1 text-xs font-black text-cut-ivory">{lang === "ar" ? "خلص" : "Sold out"}</span>
        ) : v.compareAtPrice ? (
          <span className="absolute start-3 top-3 rounded-full bg-cut-gold px-2.5 py-1 text-xs font-black text-cut-black">{lang === "ar" ? "عرض" : "Offer"}</span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        {p.brand ? <span className="text-xs font-bold uppercase tracking-wider text-cut-warm-beige">{p.brand}</span> : null}
        <h3 className="line-clamp-2 text-[0.95rem] font-bold leading-snug text-cut-ivory">{pick(lang, p.titleAr, p.titleEn)}</h3>
        <div className="mt-auto pt-1.5"><Price variant={v} lang={lang} /></div>
      </div>
    </Link>
  );
}

export function CartBadge({ lang, href }: { lang: Lang; href: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const sync = () => setN(cartCount(readCart()));
    sync();
    window.addEventListener("cut-store-cart", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("cut-store-cart", sync); window.removeEventListener("storage", sync); };
  }, []);
  return (
    <Link href={href} className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-cut-ivory/20 text-cut-ivory hover:border-cut-gold" aria-label={lang === "ar" ? `السلة: ${n}` : `Cart: ${n}`}>
      <ShoppingBag className="h-5 w-5" />
      {n > 0 ? <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cut-gold px-1 text-[11px] font-black text-cut-black">{n}</span> : null}
    </Link>
  );
}
