"use client";
import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import type { StoreProduct } from "@/lib/store/storeContract";
import { cutMatch, MATCH_BUDGETS, MATCH_NEEDS, type MatchNeed } from "@/lib/store/cutMatch";
import { ProductCard, type Lang } from "./storeUi";

/** «CUT Match»: three taps to a short list. The answers stay on the device. */
export default function CutMatch({ products, lang, hrefPattern }: { products: StoreProduct[]; lang: Lang; hrefPattern: string }) {
  const ar = lang === "ar";
  const [open, setOpen] = useState(false);
  const [need, setNeed] = useState<MatchNeed | null>(null);
  const [option, setOption] = useState<string | null>(null);
  const [budget, setBudget] = useState<number | null | undefined>(undefined);
  const needDef = MATCH_NEEDS.find((x) => x.key === need);
  const step = !need ? 1 : needDef && needDef.options.length && !option ? 2 : budget === undefined ? 3 : 4;
  const result = step === 4 && need ? cutMatch(products, { need, option, budget: budget ?? null }) : null;
  const reset = () => { setNeed(null); setOption(null); setBudget(undefined); };
  const close = () => { setOpen(false); reset(); };

  return (
    <section className="px-5 pt-6 md:px-10"><div className="mx-auto max-w-6xl">
      <button type="button" onClick={() => setOpen(true)} data-testid="cut-match-open"
        className="flex w-full items-center gap-4 rounded-2xl border border-cut-gold/50 bg-cut-espresso p-4 text-start hover:border-cut-gold">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cut-gold text-cut-black"><Sparkles className="h-6 w-6" /></span>
        <span className="flex-1">
          <span className="block font-brand text-sm tracking-[0.2em] text-cut-warm-beige">CUT MATCH</span>
          <span className="mt-0.5 block text-base font-black text-cut-ivory">{ar ? "مش عارف تختار؟ جاوب على 3 أسئلة" : "Not sure? Answer 3 questions"}</span>
        </span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 md:items-center md:justify-center" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label="CUT Match" onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-cut-ivory/15 bg-cut-espresso p-5 text-cut-ivory md:max-w-xl md:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-cut-warm-beige">{step < 4 ? (ar ? `سؤال ${step} من 3` : `Question ${step} of 3`) : "CUT Match"}</p>
              <button type="button" onClick={close} aria-label={ar ? "اقفل" : "Close"} className="rounded-full p-2 hover:bg-cut-ivory/10"><X className="h-5 w-5" /></button>
            </div>
            {step === 1 ? (
              <Ask title={ar ? "محتاج إيه؟" : "What do you need?"}>
                {MATCH_NEEDS.filter((n) => products.some((p) => p.categoryKey === n.key)).map((n) => (
                  <Choice key={n.key} onClick={() => setNeed(n.key)}>{n[lang]}</Choice>
                ))}
              </Ask>
            ) : step === 2 && needDef ? (
              <Ask title={ar ? "أنهي نوع؟" : "Which kind?"}>
                {needDef.options.map((o) => <Choice key={o.key} onClick={() => setOption(o.key)}>{o[lang]}</Choice>)}
              </Ask>
            ) : step === 3 ? (
              <Ask title={ar ? "ميزانيتك قد إيه؟" : "Your budget?"}>
                {MATCH_BUDGETS.map((b) => <Choice key={String(b.max)} onClick={() => setBudget(b.max)}>{b[lang]}</Choice>)}
              </Ask>
            ) : result ? (
              <div data-testid="cut-match-result">
                <h2 className="text-xl font-black">{result.products.length ? (ar ? "دول اللي يناسبوا اختيارك" : "These fit your answers") : (ar ? "ملقيناش حاجة" : "Nothing found")}</h2>
                {result.overBudget ? <p className="mt-2 text-sm text-cut-ivory/85">{ar ? "مفيش حاجة في ميزانيتك، فدول الأرخص." : "Nothing in your budget, so here are the lowest prices."}</p> : null}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {result.products.map((p) => <div key={p.productId} onClick={close}><ProductCard p={p} lang={lang} href={hrefPattern.replace("{slug}", p.slug)} /></div>)}
                </div>
                <p className="mt-4 text-sm leading-6 text-cut-ivory/85">{ar ? "لو مش متأكد، اسأل حلاقك أو اطلب تجربته في زيارتك الجاية من صفحة المنتج." : "Not sure? Ask your barber, or ask to try it on your next visit from the product page."}</p>
                <button type="button" onClick={reset} className="mt-4 h-12 w-full rounded-xl border border-cut-ivory/25 font-bold">{ar ? "جاوب تاني" : "Start over"}</button>
              </div>
            ) : null}
            {step > 1 && step < 4 ? (
              <button type="button" onClick={() => (step === 3 && needDef?.options.length ? setOption(null) : setNeed(null))} className="mt-4 text-sm font-bold text-cut-ivory/85 underline">{ar ? "رجوع" : "Back"}</button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div></section>
  );
}

function Ask({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><h2 className="mb-4 text-xl font-black text-cut-ivory">{title}</h2><div className="grid gap-2">{children}</div></div>;
}
function Choice({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="h-14 rounded-xl border border-cut-ivory/25 px-4 text-start text-base font-bold text-cut-ivory hover:border-cut-gold">{children}</button>;
}
