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
    <ServiceCatalog proteinOnly />
    <ServiceAnswers topic="protein" />
  </ServiceLanding></>;
}
