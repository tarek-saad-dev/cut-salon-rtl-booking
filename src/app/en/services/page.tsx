import { EnglishLanding, EnglishCatalog } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en/services" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() { return <EnglishLanding path={path}><EnglishCatalog /><nav className="flex flex-wrap gap-4"><a href="/en/groom" className="text-cut-warm-beige underline">Groom packages</a><a href="/en/services/hair-protein" className="text-cut-warm-beige underline">Hair protein</a></nav></EnglishLanding>; }
