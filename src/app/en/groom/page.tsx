import Link from "next/link";
import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, GroomPackages } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import { groomPageEn } from "@/lib/serviceContent";

const path = "/en/groom" as const;
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);

/** Same page as /groom, in English. */
export default function Page() {
  return <><StructuredData path={path} faq={groomPageEn.faq} /><ServiceLanding language="en" eyebrow="CUT SALON / GROOM EXPERIENCE" title={englishCopy[path].heading} intro="Plan your day early. Pick the package that suits you, set the services and extras with our team, then book the time and branch that fit your wedding schedule.">
    <GroomPackages language="en" />
    <section aria-labelledby="groom-guide" className="pt-4">
      <h2 id="groom-guide" className="text-2xl font-bold">Before you book: the preparation timeline</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">What to do two weeks before the wedding, and what to leave for the day itself.</p>
      <Link href="/guides/groom-preparation-checklist" hrefLang="ar" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">Read the groom guide (in Arabic)</Link>
    </section>
    <ServiceAnswers topic="groom" language="en" />
  </ServiceLanding></>;
}
