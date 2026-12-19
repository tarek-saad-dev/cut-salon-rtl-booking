import type { ReactNode } from "react";
import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import { loadPublicCatalog, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";
import FooterSection from "@/components/FooterSection";

const cta = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";
const secondary = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige hover:bg-cut-bronze/10";
const money = (price: number) => price.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج.م";

export function ServiceLanding({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return <><main dir="rtl" lang="ar" className="min-h-screen bg-cut-black pb-16 text-cut-ivory">
    <div className="mx-auto max-w-6xl px-5 py-16 md:px-10 md:py-24">
      <nav aria-label="مسار الصفحة" className="mb-8 flex flex-wrap gap-4 text-sm text-cut-warm-beige"><Link href="/">الرئيسية</Link><Link href="/services">الخدمات</Link><Link href="/prices">الأسعار</Link></nav>
      <header className="border-b border-cut-bronze/25 pb-10">
        <p dir="ltr" className="w-fit text-xs font-bold tracking-[0.22em] text-cut-bronze">{eyebrow}</p>
        <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl leading-8 text-cut-ivory/80">{intro}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/book" className={cta}>احجز موعدك</Link><a href={publicContact.whatsapp} className={secondary}>استفسر على واتساب</a></div>
      </header>
      {children}
      <nav aria-label="فروع CUT Salon" className="mt-12 border-t border-cut-bronze/25 pt-8">
        <h2 className="text-xl font-bold">اختار الفرع المناسب ليك</h2>
        <div className="mt-5 flex flex-wrap gap-3">{Object.values(branches).map(branch => <Link key={branch.code} href={branch.path} className={secondary}>{branch.name}</Link>)}</div>
      </nav>
    </div>
  </main><FooterSection /></>;
}

export async function ServiceCatalog({ proteinOnly = false }: { proteinOnly?: boolean }) {
  const groups = await loadPublicCatalog(proteinOnly);
  return <section className="py-10" aria-labelledby="catalog-title">
    <h2 id="catalog-title" className="text-3xl font-black">الخدمات والأسعار الحالية</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">الأسعار بالجنيه المصري من كتالوج CUT Salon. اختر الفرع والموعد، وتأكد من توافر الخدمة والسعر النهائي عند الحجز.</p>
    {groups?.length ? <div className="mt-7 grid gap-5 md:grid-cols-2">{groups.map(group => <article key={group.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
      <h3 className="text-xl font-bold text-cut-warm-beige">{group.name}</h3>
      <ul className="mt-2 divide-y divide-cut-bronze/15">{group.services.map(service => <li key={service.id} className="flex items-start justify-between gap-4 py-4">
        <div><p className="font-semibold">{service.name}</p>{service.duration && <p className="mt-1 text-xs text-cut-ivory/65">{service.duration} دقيقة</p>}
          <Link href={buildBookHref({ mode: "nearest", serviceIds: [service.id] })} className="mt-2 inline-block text-sm font-bold text-cut-warm-beige underline">احجز الخدمة</Link>
        </div><p className="shrink-0 font-bold tabular-nums">{money(service.price)}</p>
      </li>)}</ul>
    </article>)}</div> : <p className="mt-6 leading-7 text-cut-ivory/70">{groups === null ? "تعذر تحميل قائمة الأسعار حاليًا." : "لا توجد خدمات مطابقة متاحة للعرض حاليًا."}</p>}
    <Link href="/book" className={secondary + " mt-6"}>اعرف المواعيد المتاحة</Link>
  </section>;
}

export async function GroomPackages() {
  const packages = await loadPublicGroomPackages();
  return <section className="py-10" aria-labelledby="groom-packages">
    <h2 id="groom-packages" className="text-3xl font-black">باقات العريس المتاحة</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">السعر والخدمات الأساسية من كتالوج CUT Salon. الإضافات الاختيارية والسعر النهائي والفرع تتأكد عند تخصيص الباقة والحجز.</p>
    {packages?.length ? <div className="mt-7 grid gap-6 md:grid-cols-2">{packages.map(pack => <article key={pack.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="text-xl font-bold">{pack.name}</h3><strong className="text-cut-warm-beige">{money(pack.price)}</strong></div>
      {pack.duration && <p className="mt-2 text-sm text-cut-ivory/65">{pack.duration} دقيقة</p>}
      <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7">{pack.includes.map((name, index) => <li key={index}>{name}</li>)}</ul>
      <Link href={pack.href} className={cta + " mt-5"}>احجز {pack.name}</Link>
    </article>)}</div> : <p className="mt-6 leading-7 text-cut-ivory/70">{packages === null ? "تعذر تحميل الباقات حاليًا." : "لا توجد باقات متاحة للعرض حاليًا."}</p>}
    <Link href="/prices#groom" className={secondary + " mt-6"}>تخصيص باقة العريس</Link>
  </section>;
}

type ProteinTypesCopy = { typesHeading: string; types: readonly { name: string; prices: readonly number[]; note: string }[]; duration: string };
/** Static, owner-approved protein table (item 12). Live catalog prices are still listed separately below. */
export function ProteinTypes({ content, language = "ar" }: { content: ProteinTypesCopy; language?: "ar" | "en" }) {
  const en = language === "en";
  const price = (value: number) => en ? "EGP " + value.toLocaleString("en-US") : value.toLocaleString("en-US") + " ج.م";
  const columns = en ? ["Type", "Short hair", "Medium hair", "Long hair"] : ["النوع", "شعر قصير", "شعر وسط", "شعر طويل"];
  return <section className="py-10" aria-labelledby="protein-types">
    <h2 id="protein-types" className="text-3xl font-black">{content.typesHeading}</h2>
    <div className="mt-6 overflow-x-auto rounded-xl border border-cut-bronze/25">
      <table className="w-full text-start text-sm md:text-base">
        <thead className="bg-cut-espresso text-cut-warm-beige"><tr>{columns.map(column => <th key={column} scope="col" className="px-2 py-3 text-start font-bold md:px-4">{column}</th>)}</tr></thead>
        <tbody className="divide-y divide-cut-bronze/15">{content.types.map(type => <tr key={type.name}>
          <th scope="row" className="px-2 py-3 text-start font-semibold md:px-4">{type.name}</th>
          {type.prices.map((value, index) => <td key={index} className="whitespace-nowrap px-2 py-3 tabular-nums md:px-4">{price(value)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mt-4 font-semibold">{content.duration}</p>
    <ul className="mt-4 space-y-2 leading-7 text-cut-ivory/80">{content.types.map(type => <li key={type.name}><strong className="text-cut-ivory">{type.name}:</strong> {type.note}</li>)}</ul>
  </section>;
}
