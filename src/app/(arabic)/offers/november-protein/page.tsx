import Link from "next/link";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = {
  ...publicPageMetadata("/offers/november-protein", "انتهى عرض بروتين نوفمبر | CUT Salon", "انتهى عرض نوفمبر 2026. راجع قائمة الخدمات والأسعار الحالية في CUT Salon."),
  robots: { index: false, follow: true },
};

// Historical campaign URL remains useful to old shared links without advertising expired prices.
export default function Page() {
  return (
    <main dir="rtl" lang="ar" className="min-h-screen bg-cut-black px-5 py-24 text-cut-ivory">
      <section className="mx-auto max-w-2xl">
        <p className="text-cut-bronze">CUT SALON / NOVEMBER 2026</p>
        <h1 className="mt-5 text-4xl font-black">انتهى عرض بروتين نوفمبر</h1>
        <p className="mt-5 leading-loose text-cut-ivory/80">انتهت فترة العرض في 30 نوفمبر 2026. لمعرفة الخدمات والأسعار الحالية، تقدر تراجع قائمة الأسعار أو تحجز موعدًا جديدًا.</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/prices" className="rounded-lg bg-cut-ivory px-6 py-3 font-bold text-cut-black">الأسعار الحالية</Link>
          <Link href="/book" className="rounded-lg border border-cut-bronze/50 px-6 py-3 font-bold">احجز موعدًا</Link>
        </div>
      </section>
    </main>
  );
}
