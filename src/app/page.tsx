import { Suspense } from "react";
import { publicPageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import DecemberHomePromo from "@/components/home/DecemberHomePromo";
import NovemberProteinPromo from "@/components/home/NovemberProteinPromo";
import { readDecemberRates } from "@/lib/december/rates";
import HomePageClient from "@/components/HomePageClient";

// Campaign flags are read at request time; never freeze the pre-launch homepage at build time.
export const dynamic = 'force-dynamic';
export const metadata = publicPageMetadata("/", SITE_TITLE, SITE_DESCRIPTION);

async function CampaignPromo() {
  const rates = await readDecemberRates(2000);
  return <><DecemberHomePromo rates={rates} launched />{!rates && <NovemberProteinPromo />}</>;
}

export default function Home() {
  const showDecember = process.env.DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED === 'true' &&
    process.env.DECEMBER_EXAM_HOME_PREVIEW_ENABLED === 'true';
  return <HomePageClient campaignPromo={showDecember ? <Suspense fallback={<DecemberHomePromo rates={null} launched />}><CampaignPromo /></Suspense> : undefined} />;
}
