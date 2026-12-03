import StructuredData from "@/components/StructuredData";
import { publicPageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import DecemberHomePromo from "@/components/home/DecemberHomePromo";
import {readDecemberRates} from "@/lib/december/rates";
import HomePageClient from "@/components/HomePageClient";

// Campaign flags are read at request time; never freeze the pre-launch homepage at build time.
export const dynamic = 'force-dynamic';

export const metadata = publicPageMetadata("/", SITE_TITLE, SITE_DESCRIPTION);

export default async function Home() {
  const launched=process.env.DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED==='true';
  const rates=launched&&process.env.DECEMBER_EXAM_HOME_PREVIEW_ENABLED==='true'?await readDecemberRates():null;
  return <><StructuredData path="/" /><HomePageClient campaignPromo={rates?<DecemberHomePromo rates={rates} launched={launched}/>:undefined} /></>;
}
