"use client";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useOptionalLanguage } from "@/context/LanguageContext";
import { STORE_CATEGORIES, STORE_FINISHES, type BarberPicks as Picks, type StoreProduct } from "@/lib/store/storeContract";
import { EMPTY_FILTERS, filterProducts, type StoreFilters } from "@/lib/store/storeSearch";
import { branchName, CartBadge, ProductCard, type Lang } from "./storeUi";
import BarberPicks from "./BarberPicks";
import CutMatch from "./CutMatch";
import ReadyKits from "./ReadyKits";

const IDEAS: Record<Lang, string[]> = {
  ar: ["تثبيت من غير لمعة", "كريم للكيرلي", "حاجة للدقن تحت 500", "هدية لعريس"],
  en: ["Hold without shine", "Curly cream", "Beard under 500", "Groom gift"],
};

export default function StoreHome({ products, branchIds, hrefPattern, cartHref, picks = [], cartEnabled = false }: { products: StoreProduct[]; branchIds: number[]; hrefPattern: string; cartHref: string; picks?: Picks; cartEnabled?: boolean }) {
  const lang: Lang = useOptionalLanguage()?.lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const [q, setQ] = useState("");
  const [f, setF] = useState<StoreFilters>(EMPTY_FILTERS);
  const [panel, setPanel] = useState(false);
  const shown = useMemo(() => filterProducts(products, q, f), [products, q, f]);
  const categories = STORE_CATEGORIES.filter((c) => products.some((p) => p.categoryKey === c.key));
  const brands = [...new Set(products.map((p) => p.brand).filter((b): b is string => !!b))].sort();
  const active = Object.entries(f).filter(([k, v]) => k !== "sort" && v !== null && v !== false).length;
  const set = (patch: Partial<StoreFilters>) => setF((x) => ({ ...x, ...patch }));

  return (
    <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-cut-black pb-24 font-ui text-cut-ivory">
      <section className="relative overflow-hidden border-b border-cut-ivory/10 bg-[radial-gradient(ellipse_at_top,#2a0a10_0%,#050505_70%)] px-5 pb-8 pt-10 md:px-10 md:pt-16">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-4">
          <div>
            <p className="font-brand text-sm tracking-[0.35em] text-cut-warm-beige">CUT STORE</p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-cut-ivory md:text-6xl">{ar ? "خليك بنفس اللوك كل يوم" : "Your style. Every day."}</h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-cut-ivory/85">{ar ? "نفس المنتجات اللي حلاقك بيستخدمها في الصالون، واستلمها من الفرع." : "The products your barber uses in the salon, ready at the branch."}</p>
          </div>
          <CartBadge lang={lang} href={cartHref} />
        </div>
        <div className="mx-auto mt-7 max-w-6xl">
          <label className="relative block">
            <span className="sr-only">{ar ? "دوّر في المتجر" : "Search the store"}</span>
            <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cut-ivory/70" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search"
              placeholder={ar ? "اكتب اللي محتاجه… مثلًا: تثبيت قوي من غير لمعة" : "What do you need? e.g. strong hold, no shine"}
              className="h-14 w-full rounded-2xl border border-cut-ivory/20 bg-cut-espresso pe-4 ps-12 text-base text-cut-ivory placeholder:text-cut-ivory/75 focus:border-cut-gold focus:outline-none" />
          </label>
          {!q ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {IDEAS[lang].map((idea) => (
                <button key={idea} type="button" onClick={() => setQ(idea)} className="rounded-full border border-cut-ivory/20 px-3.5 py-1.5 text-sm font-bold text-cut-ivory hover:border-cut-gold">{idea}</button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div className="sticky top-0 z-20 border-b border-cut-ivory/10 bg-cut-black/95 backdrop-blur">
        <div className="px-5 md:px-10"><div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto py-3">
          <button type="button" onClick={() => setPanel(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cut-ivory/25 px-3.5 py-2 text-sm font-bold text-cut-ivory">
            <SlidersHorizontal className="h-4 w-4" />{ar ? "فلتر" : "Filter"}{active ? <span className="rounded-full bg-cut-gold px-1.5 text-xs font-black text-cut-black">{active}</span> : null}
          </button>
          <button type="button" onClick={() => set({ category: null })} className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-bold ${!f.category ? "bg-cut-ivory text-cut-black" : "border border-cut-ivory/25 text-cut-ivory"}`}>{ar ? "الكل" : "All"}</button>
          {categories.map((c) => (
            <button key={c.key} type="button" onClick={() => set({ category: f.category === c.key ? null : c.key })}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-bold ${f.category === c.key ? "bg-cut-ivory text-cut-black" : "border border-cut-ivory/25 text-cut-ivory"}`}>{c[lang]}</button>
          ))}
        </div></div>
      </div>

      {!q && !active && !f.category ? <>
        <CutMatch products={products} lang={lang} hrefPattern={hrefPattern} />
        <BarberPicks barbers={picks} lang={lang} hrefPattern={hrefPattern} />
        <ReadyKits products={products} lang={lang} hrefPattern={hrefPattern} cartHref={cartHref} cartEnabled={cartEnabled} />
      </> : null}
      <section className="px-5 pt-6 md:px-10"><div className="mx-auto max-w-6xl">
        <p className="mb-4 text-sm font-bold text-cut-ivory/80" aria-live="polite">
          {ar ? `${shown.length} منتج` : `${shown.length} products`}
        </p>
        {shown.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
            {shown.map((p) => <ProductCard key={p.productId} p={p} lang={lang} href={hrefPattern.replace("{slug}", p.slug)} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-cut-ivory/15 bg-cut-espresso p-8 text-center">
            <p className="text-lg font-bold text-cut-ivory">{ar ? "ملقيناش حاجة بالكلام ده" : "Nothing matches that"}</p>
            <p className="mt-2 text-sm text-cut-ivory/80">{ar ? "جرّب كلمة تانية، أو اسأل حلاقك في زيارتك الجاية." : "Try other words, or ask your barber on your next visit."}</p>
            <button type="button" onClick={() => { setQ(""); setF(EMPTY_FILTERS); }} className="mt-4 rounded-full bg-cut-ivory px-4 py-2 text-sm font-black text-cut-black">{ar ? "اعرض الكل" : "Show all"}</button>
          </div>
        )}
      </div></section>

      {panel ? (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 md:items-center md:justify-center" onClick={() => setPanel(false)}>
          <div role="dialog" aria-modal="true" aria-label={ar ? "فلتر" : "Filter"} onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border border-cut-ivory/15 bg-cut-espresso p-5 text-cut-ivory md:max-w-lg md:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">{ar ? "فلتر" : "Filter"}</h2>
              <button type="button" onClick={() => setPanel(false)} aria-label={ar ? "اقفل" : "Close"} className="rounded-full p-2 hover:bg-cut-ivory/10"><X className="h-5 w-5" /></button>
            </div>
            <Group title={ar ? "متوفر في" : "Available at"}>
              <Chip on={!f.branchId && !f.inStockOnly} onClick={() => set({ branchId: null, inStockOnly: false })}>{ar ? "أي مكان" : "Anywhere"}</Chip>
              <Chip on={f.inStockOnly && !f.branchId} onClick={() => set({ branchId: null, inStockOnly: true })}>{ar ? "أي فرع" : "Any branch"}</Chip>
              {branchIds.map((b) => <Chip key={b} on={f.branchId === String(b)} onClick={() => set({ branchId: String(b), inStockOnly: true })}>{branchName(String(b), lang)}</Chip>)}
            </Group>
            <Group title={ar ? "النتيجة" : "Finish"}>
              <Chip on={!f.finish} onClick={() => set({ finish: null })}>{ar ? "الكل" : "All"}</Chip>
              {Object.entries(STORE_FINISHES).map(([k, v]) => <Chip key={k} on={f.finish === k} onClick={() => set({ finish: k })}>{v[lang]}</Chip>)}
            </Group>
            <Group title={ar ? "الثبات" : "Hold"}>
              <Chip on={f.minHold == null} onClick={() => set({ minHold: null })}>{ar ? "أي ثبات" : "Any"}</Chip>
              <Chip on={f.minHold === 2} onClick={() => set({ minHold: 2 })}>{ar ? "متوسط وأكتر" : "Medium+"}</Chip>
              <Chip on={f.minHold === 4} onClick={() => set({ minHold: 4 })}>{ar ? "قوي" : "Strong"}</Chip>
            </Group>
            {brands.length > 1 ? (
              <Group title={ar ? "البراند" : "Brand"}>
                <Chip on={!f.brand} onClick={() => set({ brand: null })}>{ar ? "الكل" : "All"}</Chip>
                {brands.map((b) => <Chip key={b} on={f.brand === b} onClick={() => set({ brand: b })}>{b}</Chip>)}
              </Group>
            ) : null}
            <Group title={ar ? "الترتيب" : "Sort"}>
              <Chip on={f.sort === "featured"} onClick={() => set({ sort: "featured" })}>{ar ? "المقترح" : "Featured"}</Chip>
              <Chip on={f.sort === "price-asc"} onClick={() => set({ sort: "price-asc" })}>{ar ? "الأرخص" : "Lowest price"}</Chip>
              <Chip on={f.sort === "price-desc"} onClick={() => set({ sort: "price-desc" })}>{ar ? "الأغلى" : "Highest price"}</Chip>
            </Group>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setF(EMPTY_FILTERS)} className="h-12 flex-1 rounded-xl border border-cut-ivory/25 font-bold">{ar ? "امسح" : "Clear"}</button>
              <button type="button" onClick={() => setPanel(false)} className="h-12 flex-[2] rounded-xl bg-cut-gold font-black text-cut-black">{ar ? `اعرض ${shown.length}` : `Show ${shown.length}`}</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="mb-4"><legend className="mb-2 text-sm font-black text-cut-warm-beige">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full px-3.5 py-2 text-sm font-bold ${on ? "bg-cut-ivory text-cut-black" : "border border-cut-ivory/25 text-cut-ivory"}`}>{children}</button>;
}
