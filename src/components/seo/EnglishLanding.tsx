import Link from "next/link";
import type { ReactNode } from "react";
import StructuredData from "@/components/StructuredData";
import HeroPicture from "@/components/HeroPicture";
import { branches, publicContact, englishMapEmbed, type Branch } from "@/lib/branches";
import type { FaqItem } from "@/lib/structuredData";
import { branchFaqEn } from "@/lib/serviceContent";
import { englishCopy, localizedPair, type EnglishLandingPath } from "@/lib/localizedRoutes";
import { loadPublicCatalog, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";

const primary = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black hover:bg-cut-warm-beige focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";
const secondary = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/45 px-5 py-3 font-bold text-cut-warm-beige hover:bg-cut-bronze/10";
const card = "rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5 md:p-7";
const money = (value: number) => "EGP " + value.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function EnglishNavigation({ path }: { path: EnglishLandingPath }) {
  return <header lang="en" dir="ltr" className="border-b border-cut-bronze/25 bg-cut-black text-cut-ivory">
    <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 md:px-10">
      <Link href="/en" className="me-auto font-brand text-xl font-black tracking-widest">CUT SALON</Link>
      <Link href="/en/services" className="py-2 text-sm">Services</Link>
      <Link href="/en/prices" className="py-2 text-sm">Prices</Link>
      <Link href="/en/groom" className="py-2 text-sm">Groom</Link>
      <Link href={localizedPair(path)![0]} hrefLang="ar-EG" lang="ar" className="rounded border border-cut-bronze/40 px-3 py-2 text-sm font-bold text-cut-warm-beige">العربية</Link>
    </nav>
  </header>;
}
export function EnglishLanding({ path, children, faq }: { path: EnglishLandingPath; children: ReactNode; faq?: readonly FaqItem[] }) {
  const copy = englishCopy[path];
  return <main lang="en" dir="ltr" className="min-h-screen bg-cut-black text-cut-ivory">
    <StructuredData path={path} faq={faq} />
    <EnglishNavigation path={path} />
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 md:px-10 md:pt-20">
      <header className="border-b border-cut-bronze/25 pb-10">
        <p className="text-xs font-bold tracking-[0.22em] text-cut-bronze">CUT SALON / ALEXANDRIA</p>
        <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight md:text-6xl">{copy.heading}</h1>
        <p className="mt-5 max-w-2xl leading-8 text-cut-ivory/80">{copy.description}</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/book" className={primary}>Book an appointment</Link><a href={publicContact.whatsapp} className={secondary}>Ask on WhatsApp</a></div>
      </header>
      {children}
      <section className="mt-10 border-t border-cut-bronze/25 pt-8">
        <h2 className="text-2xl font-bold">Our Alexandria locations</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">{Object.values(branches).map(branch => <Link key={branch.code} href={"/en" + branch.path} className={card}><h3 className="text-xl font-bold">{branch.englishName}</h3><p className="mt-2 text-cut-ivory/70">{branch.addressEn}</p><p className="mt-1 text-sm text-cut-ivory/60">{branch.hoursEn}</p><p className="mt-4 text-sm font-bold text-cut-warm-beige">View branch and map</p></Link>)}</div>
      </section>
    </div>
    <footer className="border-t border-cut-bronze/25 px-5 py-8 text-center text-sm text-cut-ivory/70">
      <p>CUT Salon · Alexandria, Egypt · <a href={`tel:${publicContact.telephone}`}>{publicContact.display}</a></p>
      <nav aria-label="Explore CUT Salon" className="mt-4 flex flex-wrap justify-center gap-4"><Link href="/en/services/hair-protein">Hair protein</Link><Link href="/en/groom">Groom packages</Link><Link href="/en/prices">Current prices</Link></nav>
    </footer>
  </main>;
}
export function EnglishHome() {
  return <EnglishLanding path="/en">
    <div className="relative mt-8 h-56 overflow-hidden rounded-xl bg-cut-espresso md:h-80"><HeroPicture alt="CUT Salon men’s barbershop in Alexandria" /></div>
    <section className="py-10"><h2 className="text-2xl font-bold">Find your next look</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-3">{[
        ["/en/services", "Haircuts and beard care", "Explore services and choose a grooming routine."],
        ["/en/services/hair-protein", "Hair protein", "Review available services and discuss your hair before treatment."],
        ["/en/groom", "Wedding preparation", "Explore groom packages and plan your appointment before the big day."],
      ].map(([href, title, description]) => <Link key={href} href={href} className={card}><h3 className="text-xl font-bold">{title}</h3><p className="mt-3 leading-7 text-cut-ivory/70">{description}</p></Link>)}</div>
    </section>
    <section className="border-t border-cut-bronze/25 pt-8"><h2 className="text-2xl font-bold">How to book</h2><p className="mt-4 max-w-2xl leading-8 text-cut-ivory/80">Choose a service, branch or preferred barber, then select an available appointment and confirm the details. Ask our team for help before visiting.</p><Link href="/en/prices" className={secondary + " mt-5"}>View current prices</Link></section>
  </EnglishLanding>;
}
export function EnglishBranch({ branch }: { branch: Branch }) {
  const path = ("/en" + branch.path) as EnglishLandingPath;
  const bookHref = buildBookHref({ mode: "branch", branch: branch.code });
  const faq = branchFaqEn(branch);
  return <EnglishLanding path={path} faq={faq}>
    <section className="py-10" aria-labelledby="branch-facts"><h2 id="branch-facts" className="text-2xl font-bold">Address, hours and phone</h2>
      <dl className="mt-5 grid gap-5 leading-8 md:grid-cols-3">
        <div><dt className="font-bold text-cut-warm-beige">📍 Address</dt><dd><address className="not-italic">{branch.addressEn}</address></dd></div>
        <div><dt className="font-bold text-cut-warm-beige">⏰ Opening hours</dt><dd>{branch.hoursEn}</dd></div>
        <div><dt className="font-bold text-cut-warm-beige">📞 Phone</dt><dd className="flex flex-col">
          {branch.phone && <a href={`tel:${branch.phone.telephone}`} className="underline">{branch.phone.display}</a>}
          <a href={publicContact.whatsapp} className="underline">WhatsApp {publicContact.localDisplay}</a>
        </dd></div>
      </dl>
    </section>
    <section className="border-t border-cut-bronze/25 py-10" aria-labelledby="find-branch"><h2 id="find-branch" className="text-2xl font-bold">Find this branch</h2>
      <div className="mt-5 overflow-hidden rounded-xl border border-cut-bronze/25">
        <iframe src={englishMapEmbed(branch)} width="100%" height="400" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" title={`Map of ${branch.schemaName}`} />
      </div>
      <div className="mt-5 flex flex-wrap gap-3"><a href={branch.directions} target="_blank" rel="noopener" className={secondary}>Get directions</a><Link href={bookHref} className={primary}>Book this branch</Link></div>
    </section>
    <section className="border-t border-cut-bronze/25 py-10" aria-labelledby="branch-faq"><h2 id="branch-faq" className="text-2xl font-bold">Frequently asked questions</h2>
      <div className="mt-5 divide-y divide-cut-bronze/20">{faq.map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer font-bold">{question}</summary><p className="mt-2 leading-8 text-cut-ivory/80">{answer}</p></details>)}</div>
    </section>
    <section className="border-t border-cut-bronze/25 pt-8"><h2 className="text-2xl font-bold">Plan your visit</h2><p className="mt-4 max-w-2xl leading-8 text-cut-ivory/80">Review the current salon catalog, choose the service you need and select an available barber and time. Confirm the branch and appointment details before booking.</p><Link href="/en/services" className={secondary + " mt-5"}>Explore services</Link></section>
  </EnglishLanding>;
}
export async function EnglishCatalog({ proteinOnly = false }: { proteinOnly?: boolean }) {
  const groups = await loadPublicCatalog(proteinOnly, "en");
  return <section className="py-10" aria-labelledby="catalog-title">
    <h2 id="catalog-title" className="text-2xl font-bold">Current services and prices</h2>
    <p className="mt-3 leading-7 text-cut-ivory/70">Prices in Egyptian pounds from the CUT Salon catalog. Confirm service availability and final price when booking.</p>
    {groups?.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">{groups.map(group => <article key={group.id} className={card}>
      <h3 className="font-bold text-cut-warm-beige" dir="auto">{group.name}</h3>
      <ul className="mt-3 divide-y divide-cut-bronze/15">{group.services.map(service => <li key={service.id} className="flex items-start justify-between gap-4 py-4"><div><p dir="auto" className="font-semibold">{service.name}</p>{service.duration && <p className="mt-1 text-sm text-cut-ivory/65">{service.duration} min</p>}<Link href={buildBookHref({ mode: "nearest", serviceIds: [service.id] })} className="mt-2 inline-block text-sm font-bold text-cut-warm-beige underline">Book service</Link></div><strong className="shrink-0">{money(service.price)}</strong></li>)}</ul>
    </article>)}</div> : <p className="mt-5 leading-7 text-cut-ivory/70">{groups === null ? "Prices are temporarily unavailable. Please contact us." : "No matching services are currently available."}</p>}
  </section>;
}
export async function EnglishGroomPackages() {
  const packages = await loadPublicGroomPackages("en");
  return <section className="py-10" aria-labelledby="groom-packages"><h2 id="groom-packages" className="text-2xl font-bold">Current groom packages</h2>
    {packages?.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">{packages.map(pack => <article key={pack.id} className={card}><h3 className="text-xl font-bold" dir="auto">{pack.name}</h3><p className="mt-2 font-bold text-cut-warm-beige">{money(pack.price)}</p>{pack.duration && <p className="mt-2 text-sm">{pack.duration} min</p>}<ul className="mt-4 list-disc space-y-2 ps-5">{pack.includes.map((name,i) => <li key={i} dir="auto">{name}</li>)}</ul><Link href={pack.href} className={primary + " mt-5"}>Book {pack.name}</Link></article>)}</div> : <p className="mt-5 leading-7 text-cut-ivory/70">{packages === null ? "Packages are temporarily unavailable. Please contact us." : "No packages are currently available."}</p>}
    <Link href="/en/prices#groom" className={secondary + " mt-6"}>Customize your groom package</Link>
  </section>;
}
