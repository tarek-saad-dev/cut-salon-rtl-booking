import StructuredData from "@/components/StructuredData";
import { ServiceLanding, GroomPackages } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/groom", "تجهيز العريس وباقات حلاقة العريس في الإسكندرية | CUT Salon", "تعرّف على باقات تجهيز العريس الحالية في CUT Salon بجليم وكامب شيزار، والخدمات الأساسية وخيارات تخصيص الباقة والحجز.");

export default function Page() {
  return <><StructuredData path="/groom" /><ServiceLanding eyebrow="CUT SALON / GROOM EXPERIENCE" title="تجهيز العريس في الإسكندرية" intro="رتّب تفاصيل يومك من بدري. اختار الباقة المناسبة ليك، وحدد الخدمات والإضافات المتاحة مع الفريق، وبعدها احجز الموعد والفرع اللي يناسب جدول الفرح.">
    <GroomPackages />
    <section className="border-t border-cut-bronze/25 py-8">
      <h2 className="text-2xl font-bold">أسئلة قبل تجهيز يوم الفرح</h2>
      <div className="mt-5 space-y-5 leading-8 text-cut-ivory/80">
        <article><h3 className="font-bold text-cut-ivory">إيه الخدمات اللي بتدخل في الباقة؟</h3><p>الخدمات الأساسية موضحة تحت كل باقة متاحة. استخدم اختيار تخصيص الباقة لمراجعة الإضافات المتاحة وسعرها.</p></article>
        <article><h3 className="font-bold text-cut-ivory">أحجز إمتى؟</h3><p>اختار موعد مناسب قبل الفرح بوقت يسمح بتجهيزك من غير استعجال، وتأكد مع الفريق من المدة والخدمات قبل تثبيت الموعد.</p></article>
        <article><h3 className="font-bold text-cut-ivory">ينفع تجهيز العريس خارج الفرع؟</h3><p>اسأل الفريق عن إمكانية التجهيز في مكان المناسبة والتكلفة والتوافر قبل الاتفاق. أي إضافة للباقة تعتمد على الخيارات المؤكدة في نظام الحجز.</p></article>
      </div>
    </section>
  </ServiceLanding></>;
}
