import StructuredData from "@/components/StructuredData";
import PricesClient from "@/components/prices/PricesClient";
import FooterSection from "@/components/FooterSection";
import { loadPricesSnapshot } from "@/lib/pricesSnapshot";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";

const path = "/en/prices" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";

/** Same page as /prices, in English. */
export default async function Page() {
  const initial = await loadPricesSnapshot();
  return <><StructuredData path={path} /><PricesClient initial={initial} languageOverride="en" /><FooterSection /></>;
}
