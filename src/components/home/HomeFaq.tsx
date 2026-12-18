import { homeFaq } from "@/lib/serviceContent";

/** Homepage FAQ (item 5). Same text is emitted as FAQPage JSON-LD from app/page.tsx. */
export default function HomeFaq() {
  return (
    <section dir="rtl" lang="ar" aria-labelledby="home-faq" className="bg-cut-black px-5 py-14 text-cut-ivory md:py-20">
      <div className="container max-w-4xl">
        <h2 id="home-faq" className="font-heading text-3xl font-bold text-cut-warm-beige md:text-4xl">أسئلة شائعة</h2>
        <div className="mt-8 divide-y divide-cut-bronze/20 border-y border-cut-bronze/20">
          {homeFaq.map(([question, answer]) => (
            <details key={question} className="group py-5">
              <summary className="cursor-pointer list-none text-lg font-bold marker:hidden">{question}</summary>
              <p className="mt-3 leading-8 text-cut-ivory/80">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
