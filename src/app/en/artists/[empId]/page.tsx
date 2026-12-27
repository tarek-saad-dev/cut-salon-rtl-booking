import Artists from "@/components/artists/Artists";
import { artistProfileMetadata, getArtistProfile } from "@/lib/artistProfile";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ empId: string }> };
export async function generateMetadata({ params }: Props) { return artistProfileMetadata((await params).empId, "en"); }
export default async function Page({ params }: Props) {
  const { empId } = await params;
  const profile = await getArtistProfile(empId);
  return <Artists key={empId} lang="en" empId={empId} initialData={profile ? { barbers: [profile.artist], branches: profile.branches } : undefined} />;
}
