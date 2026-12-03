import type { ReactNode } from "react";
import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import { loadPublicCatalogs, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";

const cta = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";
const secondary = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige hover:bg-cut-bronze/10";
const money = (price: number) => price.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج.م";

export function ServiceLanding({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return <main dir="rtl" lang="ar" className="min-h-screen bg-cut-black pb-32 text-cut-ivory">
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
  </main>;
}

export async function ServiceCatalog({ proteinOnly = false }: { proteinOnly?: boolean }) {
  const catalogs = await loadPublicCatalogs(proteinOnly);
  return <section className="py-10" aria-labelledby="catalog-title">
    <h2 id="catalog-title" className="text-3xl font-black">الخدمات والأسعار الحالية</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">الأسعار من نظام الحجز للفرع المحدد بالجنيه المصري. راجع السعر النهائي والخدمة عند الحجز.</p>
    <div className="mt-7 grid gap-5 md:grid-cols-2">
      {catalogs.map(({ branch, groups }) => <article key={branch.code} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
        <h3 className="mb-5 text-2xl font-bold">{branch.name}</h3>
        {groups?.length ? groups.map(group => <section key={group.id} className="mb-6">
          <h4 className="text-base font-bold text-cut-warm-beige">{group.name}</h4>
          <ul className="mt-2 divide-y divide-cut-bronze/15">{group.services.map(service => <li key={service.id} className="flex items-start justify-between gap-4 py-4">
            <div><p className="font-semibold">{service.name}</p>{service.duration && <p className="mt-1 text-xs text-cut-ivory/65">{service.duration} دقيقة</p>}
              <Link href={buildBookHref({ mode: "nearest", branch: branch.code, serviceIds: [service.id] })} className="mt-2 inline-block text-sm font-bold text-cut-warm-beige underline">احجز الخدمة</Link>
            </div><p className="shrink-0 font-bold tabular-nums">{money(service.price)}</p>
          </li>)}</ul>
        </section>) : <p className="leading-7 text-cut-ivory/70">{groups === null ? "تعذر تحميل قائمة الأسعار حاليًا." : "لا توجد خدمات مطابقة متاحة للعرض حاليًا."}</p>}
        <Link href={buildBookHref({ mode: "branch", branch: branch.code })} className={secondary}>عرض المتاح في الفرع</Link>
      </article>)}
    </div>
  </section>;
}

export async function GroomPackages() {
  const catalogs = await loadPublicGroomPackages();
  return <section className="py-10" aria-labelledby="groom-packages">
    <h2 id="groom-packages" className="text-3xl font-black">باقات العريس المتاحة</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">السعر والخدمات الأساسية من نظام الباقات. الإضافات الاختيارية والسعر النهائي تتأكد عند تخصيص الباقة.</p>
    <div className="mt-7 grid gap-6 md:grid-cols-2">{catalogs.map(({ branch, packages }) => <article key={branch.code} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
      <h3 className="text-2xl font-black">{branch.name}</h3>
      {packages?.length ? packages.map(pack => <section key={pack.id} className="mt-6 border-t border-cut-bronze/25 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><h4 className="text-xl font-bold">{pack.name}</h4><strong className="text-cut-warm-beige">{money(pack.price)}</strong></div>
        {pack.duration && <p className="mt-2 text-sm text-cut-ivory/65">{pack.duration} دقيقة</p>}
        <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7">{pack.includes.map((name, index) => <li key={index}>{name}</li>)}</ul>
        <Link href={pack.href} className={cta + " mt-5"}>احجز الباقة الأساسية</Link>
      </section>) : <p className="mt-4 leading-7 text-cut-ivory/70">{packages === null ? "تعذر تحميل الباقات حاليًا." : "لا توجد باقات متاحة للعرض حاليًا."}</p>}
      <Link href="/prices#groom" className={secondary + " mt-5"}>تخصيص باقة العريس</Link>
    </article>)}</div>
  </section>;
}
