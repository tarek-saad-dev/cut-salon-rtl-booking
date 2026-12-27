import { publicPageMetadata } from "@/lib/seo";
import CutClubMemberGateway from "@/components/club/CutClubMemberGateway";
import CutClubMarketingLocalized from "@/components/club/marketing/CutClubMarketingLocalized";

// Public entry can render a signed-in member. It must NEVER enter the CDN cache.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export const metadata = publicPageMetadata("/cut-club",
  "CUT CLUB | محفظتك وعضويتك في CUT Salon",
  "ادخل تجربة CUT CLUB: المحفظة، CUT Coins، القسائم، المكافآت، والعضويات في واجهة واحدة. بيانات العميل الشخصية لا تظهر بدون تحقق من الهوية."
);

/** Public entry to the actual member experience, with NO fake member data. */
export default function CutClubPage() {
  return <><CutClubMarketingLocalized /><CutClubMemberGateway privateMode={false} /></>;
}
