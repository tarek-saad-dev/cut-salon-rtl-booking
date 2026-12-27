import Link from "next/link";
import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, ServiceCatalog, ProteinTypes } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import { proteinPageEn } from "@/lib/serviceContent";

const path = "/en/services/hair-protein" as const;
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);

/** Same page as /services/hair-protein, in English. */
export default function Page() {
  return <><StructuredData path={path} faq={proteinPageEn.faq} /><ServiceLanding language="en" eyebrow="CUT SALON / HAIR PROTEIN" title={englishCopy[path].heading} intro={proteinPageEn.intro}>
    <ProteinTypes content={proteinPageEn} language="en" />
    <section aria-labelledby="protein-guide" className="pt-4">
      <h2 id="protein-guide" className="text-2xl font-bold">Before your session: all about protein</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">Who protein suits, the difference between Argan, Caviar and Organic, and how to keep the result.</p>
      <Link href="/guides/men-hair-protein" hrefLang="ar" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">Read the protein guide (in Arabic)</Link>
    </section>
    <ServiceCatalog proteinOnly language="en" />
    <ServiceAnswers topic="protein" language="en" />
  </ServiceLanding></>;
}
