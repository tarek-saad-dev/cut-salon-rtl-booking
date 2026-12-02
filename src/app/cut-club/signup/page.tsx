import CutClubMemberGateway from "@/components/club/CutClubMemberGateway";

export const dynamic = "force-dynamic";
export const metadata = { title: "التسجيل في CUT CLUB", robots: { index: false, follow: false } };

export default function SignupPage() {
  return <CutClubMemberGateway initialSignup />;
}
