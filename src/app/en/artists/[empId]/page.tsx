import Artists from "@/components/artists/Artists";
export const metadata = { title: "Artist profile" };
export default async function Page({ params }: { params: Promise<{ empId: string }> }) { const { empId } = await params; return <Artists lang="en" empId={empId} />; }
