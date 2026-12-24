import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import FooterSection from "@/components/FooterSection";
import {
  findGuide,
  guideArticles,
  serializeGuideStructuredData,
  type GuideArticle,
  type GuideBlock,
} from "@/lib/guides";
import { publicPageMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guideArticles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = findGuide(slug);
  if (!article) return {};
  return publicPageMetadata(`/guides/${article.slug}`, article.title, article.description);
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

/** Renders the small inline vocabulary the approved copy uses: **bold** and [text](/href). */
function renderInline(text: string): ReactNode[] {
  return text.split(INLINE_PATTERN).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-bold text-cut-ivory">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link key={index} href={link[2]} className="font-bold text-cut-warm-beige underline">
          {link[1]}
        </Link>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function Block({ block }: { block: GuideBlock }) {
  if (block.type === "h2") {
    return <h2 className="mt-10 text-2xl font-black text-cut-ivory md:text-3xl">{block.text}</h2>;
  }
  if (block.type === "p") {
    return <p className="mt-4 leading-8 text-cut-ivory/80">{renderInline(block.text)}</p>;
  }
  if (block.type === "ul") {
    return (
      <ul className="mt-4 list-disc space-y-2 ps-6 leading-8 text-cut-ivory/80">
        {block.items.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="mt-5 overflow-x-auto rounded-xl border border-cut-bronze/25">
      <table className="w-full text-start text-sm md:text-base">
        <thead className="bg-cut-espresso text-cut-warm-beige">
          <tr>
            {block.head.map((cell) => (
              <th key={cell} scope="col" className="px-3 py-3 text-start font-bold md:px-4">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-cut-bronze/15">
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={cellIndex} scope="row" className="px-3 py-3 text-start font-semibold md:px-4">
                    {cell}
                  </th>
                ) : (
                  <td key={cellIndex} className="px-3 py-3 tabular-nums md:px-4">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function GuideArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article: GuideArticle | undefined = findGuide(slug);
  if (!article) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeGuideStructuredData(article) }}
      />
      <main dir="rtl" lang="ar" className="min-h-screen bg-cut-black pb-16 text-cut-ivory">
        <div className="mx-auto max-w-4xl px-5 py-16 md:px-10 md:py-24">
          <nav aria-label="مسار الصفحة" className="mb-8 flex flex-wrap gap-4 text-sm text-cut-warm-beige">
            <Link href="/">الرئيسية</Link>
            <Link href="/guides">أدلة</Link>
            <Link href="/prices">الأسعار</Link>
          </nav>
          <article>
            <header className="border-b border-cut-bronze/25 pb-8">
              <p className="w-fit text-xs font-bold tracking-[0.22em] text-cut-bronze">CUT SALON / GUIDES</p>
              <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight md:text-5xl">{article.h1}</h1>
              <p className="mt-4 text-sm text-cut-ivory/60">
                آخر تحديث:{" "}
                <time dateTime={article.modified}>
                  {new Intl.DateTimeFormat("ar-EG", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Africa/Cairo",
                  }).format(new Date(article.modified))}
                </time>
              </p>
            </header>
            <div className="mt-8 overflow-hidden rounded-xl border border-cut-bronze/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.image.src}
                alt={article.image.alt}
                width={article.image.width}
                height={article.image.height}
                loading="eager"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
            <section aria-labelledby="short-answer" className="mt-8 rounded-xl border border-cut-bronze/30 bg-cut-espresso p-5 md:p-7">
              <h2 id="short-answer" className="text-xl font-bold text-cut-warm-beige">
                الإجابة المختصرة
              </h2>
              <p className="mt-3 leading-8 text-cut-ivory/85">{renderInline(article.answer)}</p>
            </section>
            {article.blocks.map((block, index) => (
              <Block key={index} block={block} />
            ))}
            <section aria-labelledby="faq" className="mt-12 border-t border-cut-bronze/25 pt-8">
              <h2 id="faq" className="text-2xl font-black md:text-3xl">
                أسئلة شائعة
              </h2>
              <dl className="mt-5 space-y-5">
                {article.faq.map(([question, answer]) => (
                  <div key={question} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5">
                    <dt className="font-bold text-cut-ivory">{question}</dt>
                    <dd className="mt-2 leading-8 text-cut-ivory/80">{answer}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-labelledby="next-step" className="mt-10 rounded-xl border border-cut-bronze/30 bg-cut-espresso p-5 md:p-7">
              <h2 id="next-step" className="text-xl font-bold text-cut-warm-beige">
                الخطوة اللي بعدها
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/book"
                  className="inline-flex min-h-12 items-center rounded-lg bg-cut-ivory px-5 py-3 font-bold text-cut-black"
                >
                  احجز موعدك
                </Link>
                {article.related.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex min-h-12 items-center rounded-lg border border-cut-bronze/40 px-5 py-3 font-bold text-cut-warm-beige"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </section>
          </article>
          <nav aria-label="باقي الأدلة" className="mt-12 border-t border-cut-bronze/25 pt-8">
            <h2 className="text-xl font-bold">أدلة تانية</h2>
            <ul className="mt-4 space-y-2 text-cut-warm-beige">
              {guideArticles
                .filter((other) => other.slug !== article.slug)
                .map((other) => (
                  <li key={other.slug}>
                    <Link href={`/guides/${other.slug}`} className="underline">
                      {other.h1}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
        </div>
      </main>
      <FooterSection />
    </>
  );
}
