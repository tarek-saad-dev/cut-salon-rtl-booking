import Link from "next/link";
import { type Branch, publicContact } from "@/lib/branches";
import StructuredData from "@/components/StructuredData";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import BranchMap from "@/components/branches/BranchMap";
import BranchBarbers from "@/components/branches/BranchBarbers";
import { branchFaq } from "@/lib/serviceContent";
import FooterSection from "@/components/FooterSection";

const linkStyle = "inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 text-cut-warm-beige hover:bg-cut-bronze/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";
const primaryStyle = "inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black hover:bg-cut-warm-beige focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-bronze";

export default function BranchPage({ branch, other }: { branch: Branch; other: Branch }) {
  const bookHref = buildBookHref({ mode: "branch", branch: branch.code });
  const faq = branchFaq(branch);
  return (
    <>
    <main dir="rtl" lang="ar" className="min-h-screen bg-cut-black text-cut-ivory">
      <StructuredData path={branch.path} faq={faq} />
      <div className="container max-w-4xl px-5 py-8 md:py-16">
        <nav aria-label="مسار الصفحة" className="mb-12 flex flex-wrap gap-3 text-cut-warm-beige">
          <Link href="/" className={linkStyle}>CUT Salon — الرئيسية</Link>
          <Link href="/prices" className={linkStyle}>الخدمات والأسعار</Link>
        </nav>
        <header className="border-b border-cut-bronze/25 pb-12">
          <p lang="en" className="mb-4 tracking-widest text-cut-bronze">{branch.englishName} · Alexandria</p>
          <h1 className="font-heading text-3xl font-bold leading-relaxed md:text-5xl">CUT Salon — حلاق {branch.name} بالإسكندرية</h1>
          <p className="mt-6 text-lg leading-loose text-cut-ivory/80">{branch.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={bookHref} className={primaryStyle}>احجز زيارة لفرع {branch.name}</Link>
            <a href={branch.directions} target="_blank" rel="noopener" className={linkStyle}>الاتجاهات لفرع {branch.name}</a>
          </div>
        </header>
        <section aria-labelledby="branch-facts" className="py-10">
          <h2 id="branch-facts" className="sr-only">العنوان والمواعيد والتليفون</h2>
          <dl className="grid gap-5 leading-loose md:grid-cols-3">
            <div><dt className="font-bold text-cut-warm-beige">📍 العنوان</dt><dd><address className="not-italic">{branch.address}</address></dd></div>
            <div><dt className="font-bold text-cut-warm-beige">⏰ المواعيد</dt><dd>{branch.hours}</dd></div>
            <div><dt className="font-bold text-cut-warm-beige">📞 التليفون</dt><dd className="flex flex-col">
              {branch.phone && <a href={`tel:${branch.phone.telephone}`} className="underline"><bdi>{branch.phone.display}</bdi></a>}
              <a href={publicContact.whatsapp} className="underline">واتساب <bdi>{publicContact.localDisplay}</bdi></a>
            </dd></div>
          </dl>
        </section>
        <section aria-labelledby="location" className="border-t border-cut-bronze/25 py-10">
          <h2 id="location" className="text-2xl font-bold text-cut-warm-beige">الوصول إلى فرع {branch.name}</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">{branch.visit}</p>
          <BranchMap src={branch.mapEmbed} title={`خريطة فرع CUT Salon ${branch.name}`} />
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={branch.directions} target="_blank" rel="noopener" className={primaryStyle}>الاتجاهات لفرع {branch.name}</a>
            <Link href={bookHref} className={linkStyle}>احجز في فرع {branch.name}</Link>
          </div>
        </section>
        <BranchBarbers branch={branch} />
        <section aria-labelledby="services" className="border-t border-cut-bronze/25 py-10">
          <h2 id="services" className="text-2xl font-bold text-cut-warm-beige">الشعر واللحية — جهّز لزيارتك</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">من قصات الشعر الحديثة إلى العناية باللحية، اختَر الخدمة التي تناسب روتينك. راجع قائمة الخدمات والأسعار، وتحقق من الخيارات المتاحة أثناء الحجز قبل تأكيد موعدك.</p>
          <Link href="/prices" className={linkStyle}>تصفح الخدمات والأسعار</Link>
          <h2 className="mt-8 text-2xl font-bold text-cut-warm-beige">كيف تحجز في {branch.name}؟</h2>
          <p className="my-5 leading-loose text-cut-ivory/80">{branch.booking}</p>
          <Link href={bookHref} className={linkStyle}>ابدأ الحجز واختر الفرع</Link>
        </section>
        <section aria-labelledby="contact" className="border-t border-cut-bronze/25 py-10">
          <h2 id="contact" className="text-2xl font-bold text-cut-warm-beige">تواصل مع CUT Salon</h2>
          <p className="my-5 leading-loose">
            {branch.phone ? <>تليفون الفرع: <bdi>{branch.phone.display}</bdi> · </> : null}
            واتساب للفرعين: <bdi>{publicContact.localDisplay}</bdi>
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${branch.phone?.telephone ?? publicContact.telephone}`} className={linkStyle}>اتصل بفرع {branch.name}</a>
            <a href={publicContact.whatsapp} className={linkStyle}>واتساب CUT</a>
          </div>
        </section>
        <section aria-labelledby="branch-faq" className="border-t border-cut-bronze/25 py-10">
          <h2 id="branch-faq" className="text-2xl font-bold text-cut-warm-beige">أسئلة شائعة عن فرع {branch.name}</h2>
          <div className="mt-5 divide-y divide-cut-bronze/20">
            {faq.map(([question, answer]) => (
              <details key={question} className="py-4">
                <summary className="cursor-pointer font-bold">{question}</summary>
                <p className="mt-2 leading-8 text-cut-ivory/80">{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <nav aria-label="الفرع الآخر" className="border-t border-cut-bronze/25 pt-8">
          <Link href={other.path} className={linkStyle}>تعرّف على فرع {other.name}</Link>
        </nav>
      </div>
    </main>
    <FooterSection />
    </>
  );
}
