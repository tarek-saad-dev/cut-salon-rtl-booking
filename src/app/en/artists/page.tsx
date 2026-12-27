import Artists from "@/components/artists/Artists";
import { publicPageMetadata } from "@/lib/seo";
export const metadata = publicPageMetadata("/en/artists", "CUT Artists | CUT Salon", "Meet the artists at CUT Salon.");
export default function Page() { return <Artists lang="en" />; }
