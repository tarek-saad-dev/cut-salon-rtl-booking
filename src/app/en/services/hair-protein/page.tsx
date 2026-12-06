import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import { EnglishLanding, EnglishCatalog } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en/services/hair-protein" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() { return <EnglishLanding path={path}><EnglishCatalog proteinOnly /><ServiceAnswers topic="protein" language="en" /></EnglishLanding>; }
