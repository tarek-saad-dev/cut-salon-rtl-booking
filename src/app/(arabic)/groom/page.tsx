import { ServiceAnswers } from "@/components/seo/ServiceAnswers";
import StructuredData from "@/components/StructuredData";
import { ServiceLanding, GroomPackages } from "@/components/seo/ServiceLanding";
import { publicPageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/groom", "تجهيز العريس وباقات حلاقة العريس في الإسكندرية | CUT Salon", "تعرّف على باقات تجهيز العريس الحالية في CUT Salon بجليم وكامب شيزار، والخدمات الأساسية وخيارات تخصيص الباقة والحجز.");

export default function Page() {
  return <><StructuredData path="/groom" /><ServiceLanding eyebrow="CUT SALON / GROOM EXPERIENCE" title="تجهيز العريس في الإسكندرية" intro="رتّب تفاصيل يومك من بدري. اختار الباقة المناسبة ليك، وحدد الخدمات والإضافات المتاحة مع الفريق، وبعدها احجز الموعد والفرع اللي يناسب جدول الفرح.">
    <GroomPackages />
    <ServiceAnswers topic="groom" />
  </ServiceLanding></>;
}
