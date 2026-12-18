import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";
import { proteinPage, proteinPageEn, groomPage, groomPageEn } from "@/lib/serviceContent";
import type { FaqItem } from "@/lib/structuredData";

type Language = "ar" | "en";
type Topic = "protein" | "groom";
type Copy = { heading: string; questions: readonly FaqItem[]; locations: string; locationNote: string; prices: string; contact: string };
// FAQ text comes from serviceContent so the visible answers and the FAQPage JSON-LD are identical.
const copy: Record<Language, Record<Topic, Copy>> = {
  ar: {
    protein: {
      heading: proteinPage.faqHeading,
      questions: proteinPage.faq,
      locations: "فروع CUT SALON في الإسكندرية",
      locationNote: "اختار الفرع الأقرب ليك، وكل أنواع البروتين متاحة في الفرعين.",
      prices: "كل الخدمات والأسعار",
      contact: "استفسر عن جلسة البروتين على واتساب",
    },
    groom: {
      heading: groomPage.faqHeading,
      questions: groomPage.faq,
      locations: "اختار فرع CUT SALON المناسب",
      locationNote: "راجع موقع كل فرع ومواعيده، ورتّب ميعادك قبل الفرح بوقت كافي.",
      prices: "تخصيص الباقة والأسعار",
      contact: "استفسر عن تجهيز العريس على واتساب",
    },
  },
  en: {
    protein: {
      heading: proteinPageEn.faqHeading,
      questions: proteinPageEn.faq,
      locations: "CUT SALON locations in Alexandria",
      locationNote: "Choose the branch closest to you — all protein treatments are available at both.",
      prices: "All services and prices",
      contact: "Ask about hair protein on WhatsApp",
    },
    groom: {
      heading: groomPageEn.faqHeading,
      questions: groomPageEn.faq,
      locations: "Choose your CUT SALON location",
      locationNote: "Check each branch’s location and hours, and book well before the wedding.",
      prices: "Customize your package and view prices",
      contact: "Ask about groom preparation on WhatsApp",
    },
  },
};

export function ServiceAnswers({ topic, language = "ar" }: { topic: Topic; language?: Language }) {
  const content = copy[language][topic];
  const prefix = language === "en" ? "/en" : "";
  return <section aria-labelledby="service-answers" className="border-t border-cut-bronze/25 py-8">
    <h2 id="service-answers" className="text-2xl font-bold">{content.heading}</h2>
    <div className="mt-5 space-y-5 leading-8 text-cut-ivory/80">
      {content.questions.map(([question, answer]) => <article key={question}><h3 className="font-bold text-cut-ivory">{question}</h3><p>{answer}</p></article>)}
    </div>
    <h3 className="mt-8 text-xl font-bold">{content.locations}</h3>
    <p className="mt-3 leading-7 text-cut-ivory/80">{content.locationNote}</p>
    <div className="mt-4 flex flex-wrap gap-4">
      {Object.values(branches).map(branch => <Link key={branch.code} href={prefix + branch.path} className="font-bold text-cut-warm-beige underline">{language === "en" ? branch.englishName : branch.name}</Link>)}
    </div>
    <div className="mt-6 flex flex-wrap gap-4">
      <Link href={prefix + "/prices" + (topic === "groom" ? "#groom" : "")} className="font-bold text-cut-warm-beige underline">{content.prices}</Link>
      <a href={publicContact.whatsapp} className="font-bold text-cut-warm-beige underline">{content.contact}</a>
    </div>
  </section>;
}
