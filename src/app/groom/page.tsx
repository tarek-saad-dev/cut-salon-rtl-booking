import Link from "next/link";
import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, GroomPackages } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
import { groomPage } from "@/lib/serviceContent";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/groom", groomPage.title, groomPage.description);

export default function Page() {
  return <><StructuredData path="/groom" faq={groomPage.faq} /><ServiceLanding eyebrow="CUT SALON / GROOM EXPERIENCE" title="تجهيز العريس في الإسكندرية" intro="رتّب تفاصيل يومك من بدري. اختار الباقة المناسبة ليك، وحدد الخدمات والإضافات المتاحة مع الفريق، وبعدها احجز الموعد والفرع اللي يناسب جدول الفرح.">
    <GroomPackages />
    <section aria-labelledby="groom-guide" className="pt-4">
      <h2 id="groom-guide" className="text-2xl font-bold">قبل ما تحجز: جدول التجهيز</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">اعرف تعمل إيه قبل الفرح بأسبوعين، وإيه اللي يتعمل يوم الفرح نفسه.</p>
      <Link href="/guides/groom-preparation-checklist" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">اقرا دليل تجهيز العريس</Link>
    </section>
    <ServiceAnswers topic="groom" />
  </ServiceLanding></>;
}
