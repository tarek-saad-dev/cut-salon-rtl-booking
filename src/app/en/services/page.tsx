import StructuredData from "@/components/StructuredData";
import Link from "next/link";
import { ServiceLanding, ServiceCatalog } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";

const path = "/en/services" as const;
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);

/** Same page as /services, in English. */
export default function Page() {
  return <><StructuredData path={path} /><ServiceLanding language="en" eyebrow="CUT SALON / SERVICES" title={englishCopy[path].heading} intro="Explore CUT Salon services in Gleem and Camp Caesar, and compare what’s available before you choose your branch, barber and time.">
    <section className="grid gap-4 pt-10 md:grid-cols-2">
      <Link href="/en/groom" className="rounded-xl border border-cut-bronze/30 bg-cut-espresso p-6"><h2 className="text-2xl font-bold">Groom preparation</h2><p className="mt-3 leading-7 text-cut-ivory/70">Packages, details and how to plan your wedding day.</p></Link>
      <Link href="/en/services/hair-protein" className="rounded-xl border border-cut-bronze/30 bg-cut-espresso p-6"><h2 className="text-2xl font-bold">Hair protein</h2><p className="mt-3 leading-7 text-cut-ivory/70">Available treatments and a hair check before you choose a session.</p></Link>
    </section>
    <section aria-labelledby="services-guide" className="pt-4">
      <h2 id="services-guide" className="text-2xl font-bold">Not sure which fade to pick?</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">The difference between Low, Mid, High, Skin and Taper, and which one suits your face and your work.</p>
      <Link href="/guides/low-mid-high-fade" hrefLang="ar" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">Read the fade guide (in Arabic)</Link>
    </section>
    <ServiceCatalog language="en" />
  </ServiceLanding></>;
}
