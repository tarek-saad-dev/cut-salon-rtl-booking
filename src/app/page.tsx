import StructuredData from "@/components/StructuredData";
import { publicPageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import HomePageClient from "@/components/HomePageClient";
import HomeFaq from "@/components/home/HomeFaq";
import { homeFaq } from "@/lib/serviceContent";

export const dynamic = 'force-dynamic';
export const metadata = publicPageMetadata("/", SITE_TITLE, SITE_DESCRIPTION);

export default function Home() {
  return <><StructuredData path="/" faq={homeFaq} /><HomePageClient faqSection={<HomeFaq />} /></>;
}
