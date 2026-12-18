import { Suspense } from "react";
import StructuredData from "@/components/StructuredData";
import { publicPageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import DecemberHomePromo from "@/components/home/DecemberHomePromo";
import { readDecemberRates } from "@/lib/december/rates";
import HomePageClient from "@/components/HomePageClient";
import HomeFaq from "@/components/home/HomeFaq";
import { homeFaq } from "@/lib/serviceContent";

// Campaign flags are read at request time; never freeze the pre-launch homepage at build time.
export const dynamic = 'force-dynamic';
export const metadata = publicPageMetadata("/", SITE_TITLE, SITE_DESCRIPTION);

async function CampaignRates() {
  const rates = await readDecemberRates(2000);
  return <DecemberHomePromo rates={rates} launched />;
}

export default function Home() {
  const showDecember = process.env.DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED === 'true' &&
    process.env.DECEMBER_EXAM_HOME_PREVIEW_ENABLED === 'true' &&
    process.env.DECEMBER_EXAM_PREVIEW === 'true' &&
    process.env.DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED === 'true';
  return <><StructuredData path="/" faq={homeFaq} /><HomePageClient faqSection={<HomeFaq />} campaignPromo={showDecember ? <Suspense fallback={<DecemberHomePromo rates={null} launched />}><CampaignRates /></Suspense> : undefined} /></>;
}
