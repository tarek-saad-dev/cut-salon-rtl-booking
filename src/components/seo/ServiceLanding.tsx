import type { ReactNode } from "react";
import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import { loadPublicCatalog, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";
import FooterSection from "@/components/FooterSection";

const cta = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";
const secondary = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige hover:bg-cut-bronze/10";
type Language = "ar" | "en";
const money = (price: number, language: Language = "ar") => language === "en"
  ? "EGP " + price.toLocaleString("en-US", { maximumFractionDigits: 2 })
  : price.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج.م";
const at = (language: Language) => (path: string) => language === "en" ? (path === "/" ? "/en" : "/en" + path) : path;

const COPY = {
  ar: {
    crumbs: "مسار الصفحة", home: "الرئيسية", services: "الخدمات", prices: "الأسعار",
    book: "احجز موعدك", whatsapp: "استفسر على واتساب", branchesNav: "فروع CUT Salon", branchesTitle: "اختار الفرع المناسب ليك",
    catalogTitle: "الخدمات والأسعار الحالية",
    catalogNote: "الأسعار بالجنيه المصري من كتالوج CUT Salon. اختر الفرع والموعد، وتأكد من توافر الخدمة والسعر النهائي عند الحجز.",
    minutes: (n: number) => `${n} دقيقة`, bookService: "احجز الخدمة",
    catalogError: "تعذر تحميل قائمة الأسعار حاليًا.", catalogEmpty: "لا توجد خدمات مطابقة متاحة للعرض حاليًا.", slots: "اعرف المواعيد المتاحة",
    groomTitle: "باقات العريس المتاحة",
    groomNote: "السعر والخدمات الأساسية من كتالوج CUT Salon. الإضافات الاختيارية والسعر النهائي والفرع تتأكد عند تخصيص الباقة والحجز.",
    bookPack: (name: string) => `احجز ${name}`, groomError: "تعذر تحميل الباقات حاليًا.", groomEmpty: "لا توجد باقات متاحة للعرض حاليًا.", customize: "تخصيص باقة العريس",
  },
  en: {
    crumbs: "Breadcrumb", home: "Home", services: "Services", prices: "Prices",
    book: "Book an appointment", whatsapp: "Ask on WhatsApp", branchesNav: "CUT Salon branches", branchesTitle: "Choose the branch that suits you",
    catalogTitle: "Current services and prices",
    catalogNote: "Prices in Egyptian pounds from the CUT Salon catalog. Choose your branch and time, and confirm the service and final price when booking.",
    minutes: (n: number) => `${n} min`, bookService: "Book this service",
    catalogError: "Prices can’t be loaded right now.", catalogEmpty: "No matching services are available right now.", slots: "See available times",
    groomTitle: "Groom packages",
    groomNote: "Price and core services from the CUT Salon catalog. Optional extras, the final price and the branch are confirmed when you customize and book.",
    bookPack: (name: string) => `Book ${name}`, groomError: "Packages can’t be loaded right now.", groomEmpty: "No packages are available right now.", customize: "Customize your groom package",
  },
} as const;

export function ServiceLanding({ eyebrow, title, intro, children, language = "ar" }: { eyebrow: string; title: string; intro: string; children: ReactNode; language?: Language }) {
  const t = COPY[language];
  const href = at(language);
  return <><main dir={language === "en" ? "ltr" : "rtl"} lang={language} className="min-h-screen bg-cut-black pb-16 text-cut-ivory">
    <div className="mx-auto max-w-6xl px-5 py-16 md:px-10 md:py-24">
      <nav aria-label={t.crumbs} className="mb-8 flex flex-wrap gap-4 text-sm text-cut-warm-beige"><Link href={href("/")}>{t.home}</Link><Link href={href("/services")}>{t.services}</Link><Link href={href("/prices")}>{t.prices}</Link></nav>
      <header className="border-b border-cut-bronze/25 pb-10">
        <p dir="ltr" className="w-fit text-xs font-bold tracking-[0.22em] text-cut-bronze">{eyebrow}</p>
        <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl leading-8 text-cut-ivory/80">{intro}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/book" className={cta}>{t.book}</Link><a href={publicContact.whatsapp} className={secondary}>{t.whatsapp}</a></div>
      </header>
      {children}
      <nav aria-label={t.branchesNav} className="mt-12 border-t border-cut-bronze/25 pt-8">
        <h2 className="text-xl font-bold">{t.branchesTitle}</h2>
        <div className="mt-5 flex flex-wrap gap-3">{Object.values(branches).map(branch => <Link key={branch.code} href={href(branch.path)} className={secondary}>{language === "en" ? branch.englishName : branch.name}</Link>)}</div>
      </nav>
    </div>
  </main><FooterSection /></>;
}

export async function ServiceCatalog({ proteinOnly = false, language = "ar" }: { proteinOnly?: boolean; language?: Language }) {
  const t = COPY[language];
  const groups = await loadPublicCatalog(proteinOnly, language);
  return <section className="py-10" aria-labelledby="catalog-title">
    <h2 id="catalog-title" className="text-3xl font-black">{t.catalogTitle}</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">{t.catalogNote}</p>
    {groups?.length ? <div className="mt-7 grid gap-5 md:grid-cols-2">{groups.map(group => <article key={group.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
      <h3 className="text-xl font-bold text-cut-warm-beige" dir="auto">{group.name}</h3>
      <ul className="mt-2 divide-y divide-cut-bronze/15">{group.services.map(service => <li key={service.id} className="flex items-start justify-between gap-4 py-4">
        <div><p className="font-semibold" dir="auto">{service.name}</p>{service.duration && <p className="mt-1 text-xs text-cut-ivory/65">{t.minutes(service.duration)}</p>}
          <Link href={buildBookHref({ mode: "nearest", serviceIds: [service.id] })} className="mt-2 inline-block text-sm font-bold text-cut-warm-beige underline">{t.bookService}</Link>
        </div><p className="shrink-0 font-bold tabular-nums">{money(service.price, language)}</p>
      </li>)}</ul>
    </article>)}</div> : <p className="mt-6 leading-7 text-cut-ivory/70">{groups === null ? t.catalogError : t.catalogEmpty}</p>}
    <Link href="/book" className={secondary + " mt-6"}>{t.slots}</Link>
  </section>;
}

export async function GroomPackages({ language = "ar" }: { language?: Language }) {
  const t = COPY[language];
  const packages = await loadPublicGroomPackages(language);
  return <section className="py-10" aria-labelledby="groom-packages">
    <h2 id="groom-packages" className="text-3xl font-black">{t.groomTitle}</h2>
    <p className="mt-3 text-sm leading-7 text-cut-ivory/70">{t.groomNote}</p>
    {packages?.length ? <div className="mt-7 grid gap-6 md:grid-cols-2">{packages.map(pack => <article key={pack.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="text-xl font-bold" dir="auto">{pack.name}</h3><strong className="text-cut-warm-beige">{money(pack.price, language)}</strong></div>
      {pack.duration && <p className="mt-2 text-sm text-cut-ivory/65">{t.minutes(pack.duration)}</p>}
      <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7">{pack.includes.map((name, index) => <li key={index} dir="auto">{name}</li>)}</ul>
      <Link href={pack.href} className={cta + " mt-5"}>{t.bookPack(pack.name)}</Link>
    </article>)}</div> : <p className="mt-6 leading-7 text-cut-ivory/70">{packages === null ? t.groomError : t.groomEmpty}</p>}
    <Link href={at(language)("/prices") + "#groom"} className={secondary + " mt-6"}>{t.customize}</Link>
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
