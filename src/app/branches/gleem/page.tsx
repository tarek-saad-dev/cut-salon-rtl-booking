import PublicBranchPage from "@/components/seo/PublicBranchPage";
import { publicBranches } from "@/lib/publicBranches";
import { publicPageMetadata } from "@/lib/seo";

const branch = publicBranches[0];
export const metadata = publicPageMetadata(branch.path, branch.title, branch.description);
export const dynamic = "force-dynamic";

export default function BranchPage() {
  return <PublicBranchPage branch={branch} />;
}
