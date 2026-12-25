import StructuredData from "@/components/StructuredData";
import Link from "next/link";
import { ServiceLanding, ServiceCatalog } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/services", "خدمات الحلاقة والعناية الرجالية بالإسكندرية | CUT Salon", "دليل خدمات الشعر واللحية والعناية الرجالية وتجهيز العريس في جليم وكامب شيزار، مع الأسعار الحالية وروابط الحجز.");

export default function Page() {
  return <><StructuredData path="/services" /><ServiceLanding eyebrow="CUT SALON / SERVICES" title="خدمات الحلاقة والعناية الرجالية في الإسكندرية" intro="تعرّف على خدمات CUT Salon في جليم وكامب شيزار، وقارن الخدمات المتاحة قبل اختيار الفرع والحلاق والموعد.">
    <section className="grid gap-4 pt-10 md:grid-cols-2">
      <Link href="/groom" className="rounded-xl border border-cut-bronze/30 bg-cut-espresso p-6"><h2 className="text-2xl font-bold">تجهيز العريس</h2><p className="mt-3 leading-7 text-cut-ivory/70">الباقات والتفاصيل وخطوات تجهيز يوم الفرح.</p></Link>
      <Link href="/services/hair-protein" className="rounded-xl border border-cut-bronze/30 bg-cut-espresso p-6"><h2 className="text-2xl font-bold">بروتين الشعر</h2><p className="mt-3 leading-7 text-cut-ivory/70">الخدمات المتاحة والتقييم قبل اختيار الجلسة.</p></Link>
    </section>
    <section aria-labelledby="services-guide" className="pt-4">
      <h2 id="services-guide" className="text-2xl font-bold">مش عارف تختار نوع الفيد؟</h2>
      <p className="mt-3 leading-8 text-cut-ivory/80">الفرق بين Low وMid وHigh وSkin وTaper، وأنهي واحد يناسب شكل وشك وشغلك.</p>
      <Link href="/guides/low-mid-high-fade" className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige">اقرا دليل أنواع الفيد</Link>
    </section>
    <ServiceCatalog />
  </ServiceLanding></>;
}
