import BranchPage from "@/components/branches/BranchPage";
import { branches } from "@/lib/branches";
import { publicPageMetadata } from "@/lib/seo";
import { englishCopy } from "@/lib/localizedRoutes";

const path = "/en/branches/gleem" as const;
export const metadata = publicPageMetadata(path, englishCopy[path].title, englishCopy[path].description);

/** Same page as /branches/gleem, in English. */
export default function Page() {
  return <BranchPage branch={branches.gleem} other={branches.campCaesar} language="en" />;
}
