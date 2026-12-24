import type { Metadata } from "next";
import Link from "next/link";
import FooterSection from "@/components/FooterSection";
import { guideArticles } from "@/lib/guides";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata(
  "/guides",
  "أدلة الحلاقة والعناية الرجالية في الإسكندرية | CUT Salon",
  "أدلة CUT Salon عن أسعار الحلاقة في الإسكندرية، وتجهيز العريس قبل الفرح، وأنواع الفيد Low وMid وHigh، والبروتين للشعر الرجالي.",
);

const card =
  "block rounded-xl border border-cut-bronze/30 bg-cut-espresso p-6 transition hover:border-cut-bronze/60";

export default function GuidesPage() {
  return (
    <>
      <main dir="rtl" lang="ar" className="min-h-screen bg-cut-black pb-16 text-cut-ivory">
        <div className="mx-auto max-w-4xl px-5 py-16 md:px-10 md:py-24">
          <nav aria-label="مسار الصفحة" className="mb-8 flex flex-wrap gap-4 text-sm text-cut-warm-beige">
            <Link href="/">الرئيسية</Link>
            <Link href="/prices">الأسعار</Link>
            <Link href="/services">الخدمات</Link>
          </nav>
          <header className="border-b border-cut-bronze/25 pb-10">
            <p className="w-fit text-xs font-bold tracking-[0.22em] text-cut-bronze">CUT SALON / GUIDES</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight md:text-5xl">
              أدلة الحلاقة والعناية الرجالية في الإسكندرية
            </h1>
            <p className="mt-5 max-w-2xl leading-8 text-cut-ivory/80">
              كل اللي محتاج تعرفه قبل ما تحجز: الأسعار الحالية، وجدول تجهيز العريس، وأنواع الفيد، والبروتين
              للشعر الرجالي — من حلاقين CUT Salon في جليم وكامب شيزار.
            </p>
          </header>
          <section aria-labelledby="guides-list" className="pt-10">
            <h2 id="guides-list" className="text-2xl font-bold">
              المقالات
            </h2>
            <div className="mt-6 grid gap-4">
              {guideArticles.map((article) => (
                <Link key={article.slug} href={`/guides/${article.slug}`} className={card}>
                  <h3 className="text-xl font-bold text-cut-ivory">{article.h1}</h3>
                  <p className="mt-3 leading-7 text-cut-ivory/70">{article.description}</p>
                  <span className="mt-4 inline-block text-sm font-bold text-cut-warm-beige">اقرا الدليل</span>
                </Link>
              ))}
            </div>
          </section>
          <nav aria-label="روابط سريعة" className="mt-12 border-t border-cut-bronze/25 pt-8">
            <h2 className="text-xl font-bold">تحب تحجز على طول؟</h2>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black"
              >
                احجز موعدك
              </Link>
              <Link
                href="/prices"
                className="inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige"
              >
                الأسعار الحالية
              </Link>
            </div>
          </nav>
        </div>
      </main>
      <FooterSection />
    </>
  );
}
