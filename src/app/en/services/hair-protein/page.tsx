import { EnglishLanding, EnglishCatalog } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en/services/hair-protein" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() { return <EnglishLanding path={path}><EnglishCatalog proteinOnly /><section className="border-t border-cut-bronze/25 py-8"><h2 className="text-2xl font-bold">Before and after your session</h2><p className="mt-4 leading-8">Results vary according to hair condition and product. Discuss sensitivity, the expected result, the price and the duration before treatment. Follow the specific aftercare instructions for the product used.</p></section></EnglishLanding>; }
