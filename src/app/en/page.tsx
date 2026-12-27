import StructuredData from "@/components/StructuredData";
import HomePageClient from "@/components/HomePageClient";
import HomeFaq from "@/components/home/HomeFaq";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import { homeFaqEn } from "@/lib/serviceContent";

const path = "/en" as const;
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);

/** The same home page as Arabic, in English: one composition, language from the /en address. */
export default function Page() {
  return <><StructuredData path={path} faq={homeFaqEn} /><HomePageClient faqSection={<HomeFaq language="en" />} /></>;
}
