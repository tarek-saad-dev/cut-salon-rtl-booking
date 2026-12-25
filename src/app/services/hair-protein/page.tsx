import Link from "next/link";
import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, ServiceCatalog, ProteinTypes } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { proteinPage } from "@/lib/serviceContent";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/services/hair-protein", proteinPage.title, proteinPage.description);

export default function Page() {
  return <><StructuredData path="/services/hair-protein" faq={proteinPage.faq} /><ServiceLanding eyebrow="CUT SALON / HAIR PROTEIN" title={proteinPage.heading} intro={proteinPage.intro}>
    <ProteinTypes content={proteinPage} />
    <section aria-labelledby="protein-guide" className="pt-4">
      <h2 id="protein-guide" className="text-2xl font-bold">قبل الجلسة: كل حاجة عن البروتين</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">مين يناسبه البروتين، والفرق بين الأرجان والكافيار والعضوي، وإزاي تحافظ على النتيجة.</p>
      <Link href="/guides/men-hair-protein" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">اقرا دليل البروتين</Link>
    </section>
    <ServiceCatalog proteinOnly />
    <ServiceAnswers topic="protein" />
  </ServiceLanding></>;
}
