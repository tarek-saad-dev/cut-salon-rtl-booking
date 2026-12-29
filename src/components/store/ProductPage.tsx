"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, Check, Minus, Plus } from "lucide-react";
import { useOptionalLanguage } from "@/context/LanguageContext";
import { STORE_FINISHES, type StoreProductDetail } from "@/lib/store/storeContract";
import { formatEgp } from "@/lib/store/storeSearch";
import { addToCart } from "@/lib/store/storeCart";
import TryNextVisit from "./TryNextVisit";
import { CartBadge, LevelDots, pick, Price, StockLine, type Lang } from "./storeUi";

const HAIR: Record<string, { ar: string; en: string }> = {
  straight: { ar: "ناعم", en: "Straight" }, wavy: { ar: "مموج", en: "Wavy" }, curly: { ar: "كيرلي", en: "Curly" },
  coarse: { ar: "خشن", en: "Coarse" }, short: { ar: "قصير", en: "Short" }, medium: { ar: "متوسط", en: "Medium" }, long: { ar: "طويل", en: "Long" },
};

export default function ProductPage({ product: p, backHref, cartHref, cartEnabled }: { product: StoreProductDetail; backHref: string; cartHref: string; cartEnabled: boolean }) {
  const lang: Lang = useOptionalLanguage()?.lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const [variantId, setVariantId] = useState((p.variants.find((v) => v.isDefault) ?? p.variants[0]).variantId);
  const v = p.variants.find((x) => x.variantId === variantId) ?? p.variants[0];
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const images = p.media.filter((m) => m.kind === "IMAGE");
  const gallery = images.length ? images : p.imageUrl ? [{ kind: "IMAGE" as const, url: p.imageUrl, altAr: p.titleAr, altEn: p.titleEn }] : [];
  const [shot, setShot] = useState(0);
  const max = Math.max(1, Math.min(v.maxPerOrder, v.availableTotal));
  const soldOut = v.availableTotal <= 0;
  const Back = ar ? ArrowRight : ArrowLeft;
  const title = pick(lang, p.titleAr, p.titleEn);
  const description = pick(lang, p.descriptionAr, p.descriptionEn);
  const howTo = pick(lang, p.howToUseAr, p.howToUseEn);

  return (
    <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-cut-black pb-32 font-ui text-cut-ivory">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-10">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-bold text-cut-ivory hover:text-cut-gold"><Back className="h-4 w-4" />{ar ? "المتجر" : "Store"}</Link>
        <CartBadge lang={lang} href={cartHref} />
      </div>
      <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-2 md:px-10">
        <div>
          <div className="aspect-square overflow-hidden rounded-3xl border border-cut-ivory/10 bg-[#16110f]">
            {gallery[shot] ? (
              <img src={gallery[shot].url} alt={pick(lang, gallery[shot].altAr, gallery[shot].altEn) || title} className="h-full w-full object-contain p-6" />
            ) : <div className="flex h-full items-center justify-center font-brand text-5xl tracking-widest text-cut-ivory/25">CUT</div>}
          </div>
          {gallery.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {gallery.map((g, i) => (
                <button key={g.url} type="button" onClick={() => setShot(i)} aria-label={`${i + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-[#16110f] ${i === shot ? "border-cut-gold" : "border-cut-ivory/15"}`}>
                  <img src={g.url} alt="" className="h-full w-full object-contain p-1" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          {p.brand ? <p className="text-sm font-bold uppercase tracking-wider text-cut-warm-beige">{p.brand}</p> : null}
          <h1 className="mt-1 text-3xl font-black leading-tight text-cut-ivory md:text-4xl">{title}</h1>
          {pick(lang, p.subtitleAr, p.subtitleEn) ? <p className="mt-2 text-base leading-7 text-cut-ivory/85">{pick(lang, p.subtitleAr, p.subtitleEn)}</p> : null}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <Price variant={v} lang={lang} big />
            {v.pricePer100Ml && v.sizeMl && v.sizeMl !== 100 ? <span className="text-sm text-cut-ivory/75">{ar ? `${formatEgp(v.pricePer100Ml, lang)} لكل 100 مل` : `${formatEgp(v.pricePer100Ml, lang)} per 100 ml`}</span> : null}
          </div>

          {p.variants.length > 1 ? (
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-black text-cut-warm-beige">{ar ? "الحجم" : "Size"}</legend>
              <div className="flex flex-wrap gap-2">
                {p.variants.map((x) => (
                  <button key={x.variantId} type="button" aria-pressed={x.variantId === v.variantId} onClick={() => { setVariantId(x.variantId); setQty(1); setAdded(false); }}
                    className={`rounded-xl px-4 py-2.5 text-sm font-bold ${x.variantId === v.variantId ? "bg-cut-ivory text-cut-black" : "border border-cut-ivory/25 text-cut-ivory"} ${x.availableTotal <= 0 ? "opacity-60" : ""}`}>
                    {pick(lang, x.sizeLabelAr, x.sizeLabelEn) || (x.sizeMl ? `${x.sizeMl} ml` : formatEgp(x.price, lang))}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          {(p.holdLevel ?? p.shineLevel ?? p.washEase) != null || p.finishKey || p.hairTypes.length ? (
            <section className="mt-6 rounded-2xl border border-cut-ivory/10 bg-cut-espresso px-4 py-2">
              <LevelDots value={p.holdLevel} label={ar ? "الثبات" : "Hold"} />
              <LevelDots value={p.shineLevel} label={ar ? "اللمعان" : "Shine"} />
              <LevelDots value={p.washEase} label={ar ? "سهولة الغسيل" : "Washes out"} />
              {p.finishKey && STORE_FINISHES[p.finishKey] ? (
                <div className="flex justify-between py-2 text-sm"><span className="font-bold">{ar ? "النتيجة" : "Finish"}</span><span className="text-cut-ivory/90">{STORE_FINISHES[p.finishKey][lang]}</span></div>
              ) : null}
              {p.hairTypes.length ? (
                <div className="flex justify-between gap-3 py-2 text-sm"><span className="font-bold">{ar ? "مناسب لـ" : "Suits"}</span><span className="text-end text-cut-ivory/90">{p.hairTypes.map((h) => HAIR[h]?.[lang] ?? h).join(ar ? "، " : ", ")}</span></div>
              ) : null}
            </section>
          ) : null}

          <section className="mt-6">
            <h2 className="mb-2 text-sm font-black text-cut-warm-beige">{ar ? "متوفر في الفروع" : "At our branches"}</h2>
            <StockLine variant={v} lang={lang} />
          </section>

          {cartEnabled ? <TryNextVisit slug={p.slug} lang={lang} /> : null}

          {description ? <section className="mt-6"><h2 className="mb-2 text-lg font-black">{ar ? "عن المنتج" : "About"}</h2><p className="whitespace-pre-line leading-7 text-cut-ivory/90">{description}</p></section> : null}
          {howTo ? <section className="mt-6"><h2 className="mb-2 text-lg font-black">{ar ? "طريقة الاستخدام" : "How to use"}</h2><p className="whitespace-pre-line leading-7 text-cut-ivory/90">{howTo}</p></section> : null}
          {ar && (p.suitsAr || p.notForAr) ? (
            <section className="mt-6 grid gap-3 sm:grid-cols-2">
              {p.suitsAr ? <div className="rounded-2xl bg-[#1f3b27] p-4 text-[#e6f8ea]"><h3 className="mb-1 font-black">يناسبك لو</h3><p className="text-sm leading-6">{p.suitsAr}</p></div> : null}
              {p.notForAr ? <div className="rounded-2xl bg-cut-burgundy p-4 text-cut-ivory"><h3 className="mb-1 font-black">مش مناسب لو</h3><p className="text-sm leading-6">{p.notForAr}</p></div> : null}
            </section>
          ) : null}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cut-ivory/15 bg-cut-black/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="flex h-12 items-center rounded-xl border border-cut-ivory/25">
            <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label={ar ? "قلّل" : "Less"} className="flex h-12 w-11 items-center justify-center" disabled={soldOut}><Minus className="h-4 w-4" /></button>
            <span className="w-8 text-center font-black" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty((n) => Math.min(max, n + 1))} aria-label={ar ? "زوّد" : "More"} className="flex h-12 w-11 items-center justify-center" disabled={soldOut || qty >= max}><Plus className="h-4 w-4" /></button>
          </div>
          <button type="button" disabled={soldOut || !cartEnabled}
            onClick={() => { addToCart({ variantId: v.variantId, qty, slug: p.slug }, v.maxPerOrder); setAdded(true); }}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-cut-gold text-base font-black text-cut-black disabled:bg-cut-ivory/20 disabled:text-cut-ivory/80">
            {soldOut ? (ar ? "خلص من الفروع" : "Sold out") : added ? <><Check className="h-5 w-5" />{ar ? "اتضاف للسلة" : "Added"}</> : `${ar ? "أضف للسلة" : "Add to cart"} · ${formatEgp(v.price * qty, lang)}`}
          </button>
        </div>
      </div>
    </main>
  );
}
