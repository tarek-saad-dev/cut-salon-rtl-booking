import StructuredData from "@/components/StructuredData";
import { publicPageMetadata } from "@/lib/seo";
import PricesClient from "@/components/prices/PricesClient";
import { loadPricesSnapshot } from "@/lib/pricesSnapshot";
import FooterSection from "@/components/FooterSection";

export const dynamic = "force-dynamic";

export const metadata = publicPageMetadata("/prices", "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon", "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك.");

export default async function PricesPage() {
  const initial = await loadPricesSnapshot();
  return <><StructuredData path="/prices" /><PricesClient initial={initial} /><FooterSection /></>;
}
