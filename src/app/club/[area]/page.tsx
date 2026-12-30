import { notFound } from "next/navigation";
import type { ClubArea } from "@/components/club/CutClubExperience";
import CutClubMemberGateway from "@/components/club/CutClubMemberGateway";
import { cutPassClubEnabled } from "@/lib/club/passesContract";

const allowedAreas: readonly ClubArea[] = [
  "home", "wallet", "rewards", "memberships", "challenges", "referrals", "profile", "passes", "school", "crew",
];

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function ClubAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (!allowedAreas.some(value => value === area)) notFound();
  // CUT PASS in CUT CLUB stays hidden until CUT_PASS_CLUB_ENABLED is "true".
  if (area === "passes" && !cutPassClubEnabled()) notFound();
  return <CutClubMemberGateway area={area as ClubArea} />;
}
