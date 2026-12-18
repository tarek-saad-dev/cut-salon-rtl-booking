import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import { EnglishLanding, EnglishGroomPackages } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
import { groomPageEn } from "@/lib/serviceContent";
const path = "/en/groom" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export const dynamic = "force-dynamic";
export default function Page() { return <EnglishLanding path={path} faq={groomPageEn.faq}><EnglishGroomPackages /><ServiceAnswers topic="groom" language="en" /></EnglishLanding>; }
