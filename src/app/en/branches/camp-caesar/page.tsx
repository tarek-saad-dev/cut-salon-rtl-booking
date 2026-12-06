import { EnglishBranch } from "@/components/seo/EnglishLanding";
import { branches } from "@/lib/branches";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";
const path = "/en/branches/camp-caesar" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);
export default function Page() { return <EnglishBranch branch={branches.campCaesar} />; }
