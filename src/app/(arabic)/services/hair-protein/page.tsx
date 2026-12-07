import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, ServiceCatalog } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/services/hair-protein", "بروتين الشعر للرجال في الإسكندرية | CUT Salon", "تعرّف على جلسات بروتين الشعر الرجالي في CUT Salon، وخيارات الخدمة وأسعارها الحالية في جليم وكامب شيزار، والتقييم قبل الجلسة.");

export default function Page() {
  return <><StructuredData path="/services/hair-protein" /><ServiceLanding eyebrow="CUT SALON / HAIR PROTEIN" title="بروتين الشعر للرجال في الإسكندرية" intro="لو بتفكر في جلسة بروتين، ابدأ بتقييم شعرك مع الحلاق. نوع الشعر وحالته وطوله والمنتج المستخدم عوامل مهمة لاختيار الخدمة المناسبة وتوقع النتيجة.">
    <ServiceCatalog proteinOnly />
    <ServiceAnswers topic="protein" />
  </ServiceLanding></>;
}
