import { EnglishHome } from "@/components/seo/EnglishLanding";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export default function Page() { return <EnglishHome />; }
