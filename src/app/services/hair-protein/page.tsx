import StructuredData from "@/components/StructuredData";
import { ServiceLanding, ServiceCatalog } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/services/hair-protein", "بروتين الشعر للرجال في الإسكندرية | CUT Salon", "تعرّف على جلسات بروتين الشعر الرجالي في CUT Salon، وخيارات الخدمة وأسعارها الحالية في جليم وكامب شيزار، والتقييم قبل الجلسة.");

export default function Page() {
  return <><StructuredData path="/services/hair-protein" /><ServiceLanding eyebrow="CUT SALON / HAIR PROTEIN" title="بروتين الشعر للرجال في الإسكندرية" intro="لو بتفكر في جلسة بروتين، ابدأ بتقييم شعرك مع الحلاق. نوع الشعر وحالته وطوله والمنتج المستخدم عوامل مهمة لاختيار الخدمة المناسبة وتوقع النتيجة.">
    <ServiceCatalog proteinOnly />
    <section className="border-t border-cut-bronze/25 py-8">
      <h2 className="text-2xl font-bold">قبل ما تحجز جلسة البروتين</h2>
      <div className="mt-5 space-y-5 leading-8 text-cut-ivory/80">
        <article><h3 className="font-bold text-cut-ivory">هل النتيجة واحدة لكل أنواع الشعر؟</h3><p>لا. النتيجة بتختلف حسب طبيعة الشعر وحالته وطريقة العلاج. ناقش النتيجة المتوقعة والمنتج المستخدم قبل بدء الجلسة.</p></article>
        <article><h3 className="font-bold text-cut-ivory">إزاي أعرف السعر والمدة؟</h3><p>راجع الخدمات المعروضة للفرع، وتأكد من السعر والمدة حسب التقييم قبل الخدمة. لو السعر مش ظاهر، اسأل الفريق بدل الاعتماد على عرض قديم.</p></article>
        <article><h3 className="font-bold text-cut-ivory">إيه المطلوب بعد الجلسة؟</h3><p>اتبع تعليمات العناية الخاصة بالمنتج المستخدم، واسأل عن الغسل والحرارة والمنتجات المناسبة. لو عندك تهيج أو حساسية، اذكرها قبل بدء الجلسة.</p></article>
      </div>
    </section>
  </ServiceLanding></>;
}
