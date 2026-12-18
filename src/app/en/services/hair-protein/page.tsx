import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import { EnglishLanding, EnglishCatalog } from "@/components/seo/EnglishLanding";
import { ProteinTypes } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import { proteinPageEn } from "@/lib/serviceContent";
const path = "/en/services/hair-protein" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() {
  return <EnglishLanding path={path} faq={proteinPageEn.faq}>
    <p className="mt-10 max-w-3xl text-lg leading-8 text-cut-ivory/85">{proteinPageEn.intro}</p>
    <ProteinTypes content={proteinPageEn} language="en" />
    <EnglishCatalog proteinOnly />
    <ServiceAnswers topic="protein" language="en" />
  </EnglishLanding>;
}
