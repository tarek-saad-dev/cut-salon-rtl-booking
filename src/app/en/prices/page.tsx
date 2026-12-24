import { EnglishNavigation } from "@/components/seo/EnglishLanding";
import StructuredData from "@/components/StructuredData";
import PricesClient from "@/components/prices/PricesClient";
import { loadPricesSnapshot } from "@/lib/pricesSnapshot";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";
const path = "/en/prices" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default async function Page() {
  const initial = await loadPricesSnapshot();
  return <><StructuredData path={path} /><EnglishNavigation path={path} /><PricesClient initial={initial} languageOverride="en" /><footer lang="en" dir="ltr" className="border-t border-cut-bronze/25 bg-cut-black px-5 py-10 text-sm text-cut-ivory/70">
    <div className="mx-auto max-w-6xl">
      <p className="font-bold text-cut-ivory">CUT Salon · Alexandria, Egypt</p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {Object.values(branches).map(branch => <div key={branch.code}>
          <p className="font-bold text-cut-warm-beige">{branch.englishName}</p>
          <address className="mt-1 not-italic leading-7">{branch.addressEn}</address>
          <p className="mt-1 leading-7">{branch.hoursEn}</p>
          {branch.phone && <a href={`tel:${branch.phone.telephone}`} className="mt-1 inline-block underline">{branch.phone.display}</a>}
        </div>)}
      </div>
      <nav aria-label="Explore CUT Salon" className="mt-6 flex flex-wrap gap-4">
        <Link href="/en/services">Services</Link>
        <Link href="/en/groom">Groom packages</Link>
        <Link href="/en/prices">Current prices</Link>
        <a href={publicContact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {publicContact.localDisplay}</a>
      </nav>
    </div>
  </footer></>;
}
