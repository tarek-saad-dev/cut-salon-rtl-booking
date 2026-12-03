import { EnglishLanding, EnglishGroomPackages } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en/groom" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() { return <EnglishLanding path={path}><EnglishGroomPackages /><section className="border-t border-cut-bronze/25 py-8"><h2 className="text-2xl font-bold">Before your wedding</h2><p className="mt-4 leading-8">Choose the core services and optional extras, confirm the time needed and arrange your appointment ahead of the wedding. Ask the team about availability and cost for any off-site service before making arrangements.</p></section></EnglishLanding>; }
