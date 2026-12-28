import Link from "next/link";
import { type Branch, publicContact, englishMapEmbed } from "@/lib/branches";
import StructuredData from "@/components/StructuredData";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import BranchMap from "@/components/branches/BranchMap";
import BranchBarbers from "@/components/branches/BranchBarbers";
import { branchFaq, branchFaqEn } from "@/lib/serviceContent";
import type { StructuredPublicPath } from "@/lib/structuredData";
import FooterSection from "@/components/FooterSection";

const linkStyle = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 text-cut-warm-beige hover:bg-cut-bronze/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";
const primaryStyle = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black hover:bg-cut-warm-beige focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";

type Language = "ar" | "en";

function copyFor(branch: Branch, language: Language) {
  if (language === "en") {
    const n = branch.shortEnglishName;
    return {
      crumbs: "Breadcrumb", home: "CUT Salon home", prices: "Services and prices",
      eyebrow: `${branch.englishName} · Alexandria`, title: `CUT Salon, a men’s barber in ${n}, Alexandria`,
      intro: branch.introEn, book: `Book a visit to ${n}`, directions: `Directions to ${n}`,
      facts: "Address, hours and phone", address: "📍 Address", addressValue: branch.addressEn, hours: "⏰ Opening hours", hoursValue: branch.hoursEn, phone: "📞 Phone", whatsapp: "WhatsApp",
      locationTitle: `Getting to ${n}`, visit: branch.visitEn, mapTitle: `Map of CUT Salon ${n}`, bookHere: `Book at ${n}`,
      servicesTitle: "Hair and beard: get ready for your visit",
      servicesBody: "From modern haircuts to beard care, choose the service that fits your routine. Check the services and prices, and see the options while booking before you confirm.",
      browse: "Browse services and prices", howTitle: `How do I book at ${n}?`, booking: branch.bookingEn, start: "Start booking and choose the branch",
      contactTitle: "Contact CUT Salon", branchPhone: "Branch phone:", bothWhatsapp: "WhatsApp for both branches:", call: `Call ${n}`, whatsappCut: "WhatsApp CUT",
      faqTitle: `Questions about ${n}`, otherNav: "The other branch", other: (o: Branch) => `Discover ${o.shortEnglishName}`,
    };
  }
  const n = branch.name;
  return {
    crumbs: "مسار الصفحة", home: "CUT Salon — الرئيسية", prices: "الخدمات والأسعار",
    eyebrow: `${branch.englishName} · Alexandria`, title: `CUT Salon — حلاق ${n} بالإسكندرية`,
    intro: branch.intro, book: `احجز زيارة لفرع ${n}`, directions: `الاتجاهات لفرع ${n}`,
    facts: "العنوان والمواعيد والتليفون", address: "📍 العنوان", addressValue: branch.address, hours: "⏰ المواعيد", hoursValue: branch.hours, phone: "📞 التليفون", whatsapp: "واتساب",
    locationTitle: `الوصول إلى فرع ${n}`, visit: branch.visit, mapTitle: `خريطة فرع CUT Salon ${n}`, bookHere: `احجز في فرع ${n}`,
    servicesTitle: "الشعر واللحية — جهّز لزيارتك",
    servicesBody: "من قصات الشعر الحديثة إلى العناية باللحية، اختَر الخدمة التي تناسب روتينك. راجع قائمة الخدمات والأسعار، وتحقق من الخيارات المتاحة أثناء الحجز قبل تأكيد موعدك.",
    browse: "تصفح الخدمات والأسعار", howTitle: `كيف تحجز في ${n}؟`, booking: branch.booking, start: "ابدأ الحجز واختر الفرع",
    contactTitle: "تواصل مع CUT Salon", branchPhone: "تليفون الفرع:", bothWhatsapp: "واتساب للفرعين:", call: `اتصل بفرع ${n}`, whatsappCut: "واتساب CUT",
    faqTitle: `أسئلة شائعة عن فرع ${n}`, otherNav: "الفرع الآخر", other: (o: Branch) => `تعرّف على فرع ${o.name}`,
  };
}

export default function BranchPage({ branch, other, language = "ar" }: { branch: Branch; other: Branch; language?: Language }) {
  const en = language === "en";
  const at = (path: string) => en ? (path === "/" ? "/en" : "/en" + path) : path;
  const t = copyFor(branch, language);
  const bookHref = buildBookHref({ mode: "branch", branch: branch.code });
  const faq = en ? branchFaqEn(branch) : branchFaq(branch);
  return (
    <>
    <main dir={en ? "ltr" : "rtl"} lang={language} className="min-h-screen bg-cut-black text-cut-ivory">
      <StructuredData path={at(branch.path) as StructuredPublicPath} faq={faq} />
      <div className="container max-w-4xl px-5 py-8 md:py-16">
        <nav aria-label={t.crumbs} className="mb-12 flex flex-wrap gap-3 text-cut-warm-beige">
          <Link href={at("/")} className={linkStyle}>{t.home}</Link>
          <Link href={at("/prices")} className={linkStyle}>{t.prices}</Link>
        </nav>
        <header className="border-b border-cut-bronze/25 pb-12">
          <p lang="en" className="mb-4 tracking-widest text-cut-bronze">{t.eyebrow}</p>
          <h1 className="font-heading text-3xl font-bold leading-relaxed md:text-5xl">{t.title}</h1>
          <p className="mt-6 text-lg leading-loose text-cut-ivory/80">{t.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={bookHref} className={primaryStyle}>{t.book}</Link>
            <a href={branch.directions} target="_blank" rel="noopener" className={linkStyle}>{t.directions}</a>
          </div>
        </header>
        <section aria-labelledby="branch-facts" className="py-10">
          <h2 id="branch-facts" className="sr-only">{t.facts}</h2>
          <dl className="grid gap-5 leading-loose md:grid-cols-3">
            <div><dt className="font-bold text-cut-warm-beige">{t.address}</dt><dd><address className="not-italic">{t.addressValue}</address></dd></div>
            <div><dt className="font-bold text-cut-warm-beige">{t.hours}</dt><dd>{t.hoursValue}</dd></div>
            <div><dt className="font-bold text-cut-warm-beige">{t.phone}</dt><dd className="flex flex-col">
              {branch.phone && <a href={`tel:${branch.phone.telephone}`} className="underline"><bdi>{branch.phone.display}</bdi></a>}
              <a href={publicContact.whatsapp} className="underline">{t.whatsapp} <bdi>{publicContact.whatsappLocalDisplay}</bdi></a>
            </dd></div>
          </dl>
        </section>
        <section aria-labelledby="location" className="border-t border-cut-bronze/25 py-10">
          <h2 id="location" className="text-2xl font-bold text-cut-warm-beige">{t.locationTitle}</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">{t.visit}</p>
          <BranchMap src={en ? englishMapEmbed(branch) : branch.mapEmbed} title={t.mapTitle} />
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={branch.directions} target="_blank" rel="noopener" className={primaryStyle}>{t.directions}</a>
            <Link href={bookHref} className={linkStyle}>{t.bookHere}</Link>
          </div>
        </section>
        <BranchBarbers branch={branch} language={language} />
        <section aria-labelledby="services" className="border-t border-cut-bronze/25 py-10">
          <h2 id="services" className="text-2xl font-bold text-cut-warm-beige">{t.servicesTitle}</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">{t.servicesBody}</p>
          <Link href={at("/prices")} className={linkStyle}>{t.browse}</Link>
          <h2 className="mt-8 text-2xl font-bold text-cut-warm-beige">{t.howTitle}</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">{t.booking}</p>
          <Link href={bookHref} className={linkStyle}>{t.start}</Link>
        </section>
        <section aria-labelledby="contact" className="border-t border-cut-bronze/25 py-10">
          <h2 id="contact" className="text-2xl font-bold text-cut-warm-beige">{t.contactTitle}</h2>
          <p className="my-5 leading-loose">
            {branch.phone ? <>{t.branchPhone} <bdi>{branch.phone.display}</bdi> · </> : null}
            {t.bothWhatsapp} <bdi>{publicContact.whatsappLocalDisplay}</bdi>
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${branch.phone?.telephone ?? publicContact.telephone}`} className={linkStyle}>{t.call}</a>
            <a href={publicContact.whatsapp} className={linkStyle}>{t.whatsappCut}</a>
          </div>
        </section>
        <section aria-labelledby="branch-faq" className="border-t border-cut-bronze/25 py-10">
          <h2 id="branch-faq" className="text-2xl font-bold text-cut-warm-beige">{t.faqTitle}</h2>
          <div className="mt-5 divide-y divide-cut-bronze/20">
            {faq.map(([question, answer]) => (
              <details key={question} className="py-4">
                <summary className="cursor-pointer font-bold">{question}</summary>
                <p className="mt-2 leading-8 text-cut-ivory/80">{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <nav aria-label={t.otherNav} className="border-t border-cut-bronze/25 pt-8">
          <Link href={at(other.path)} className={linkStyle}>{t.other(other)}</Link>
        </nav>
      </div>
    </main>
    <FooterSection />
    </>
  );
}
