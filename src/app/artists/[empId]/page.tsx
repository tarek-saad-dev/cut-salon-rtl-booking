import Artists from "@/components/artists/Artists";
export const metadata = { title: "ملف الفنان" };
export default async function Page({ params }: { params: Promise<{ empId: string }> }) { const { empId } = await params; return <Artists lang="ar" empId={empId} />; }
