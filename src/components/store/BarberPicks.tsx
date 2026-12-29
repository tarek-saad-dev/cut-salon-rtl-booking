"use client";
import type { BarberPicks as Picks } from "@/lib/store/storeContract";
import { ProductCard, type Lang } from "./storeUi";

/** «ترشيحات الحلاقين»: what each CUT barber recommends, with their short note. */
export default function BarberPicks({ barbers, lang, hrefPattern }: { barbers: Picks; lang: Lang; hrefPattern: string }) {
  const shown = barbers.filter((b) => b.picks.length);
  if (!shown.length) return null;
  const ar = lang === "ar";
  return (
    <section className="px-5 pt-8 md:px-10" data-testid="barber-picks"><div className="mx-auto max-w-6xl">
      <h2 className="text-xl font-black text-cut-ivory">{ar ? "ترشيحات الحلاقين" : "Barbers' picks"}</h2>
      <div className="mt-4 space-y-6">
        {shown.map((b) => (
          <div key={b.empId}>
            <p className="mb-3 text-sm font-bold text-cut-warm-beige">{ar ? `بيرشحهم ${b.name}` : `${b.name} recommends`}</p>
            <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
              {b.picks.map(({ product, noteAr }) => (
                <div key={product.productId} className="w-44 shrink-0 snap-start md:w-52">
                  <ProductCard p={product} lang={lang} href={hrefPattern.replace("{slug}", product.slug)} />
                  {ar && noteAr ? <p className="mt-2 text-xs leading-5 text-cut-ivory/85">«{noteAr}»</p> : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div></section>
  );
}
