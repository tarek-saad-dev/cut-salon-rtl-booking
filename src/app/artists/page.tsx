import Artists from "@/components/artists/Artists";
import { publicPageMetadata } from "@/lib/seo";
export const metadata = publicPageMetadata("/artists", "فنانو CUT | CUT Salon", "تعرف على فناني CUT Salon.");
export default function Page() { return <Artists lang="ar" />; }
