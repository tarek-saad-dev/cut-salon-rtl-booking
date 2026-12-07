import Link from "next/link";
import { branches, publicContact } from "@/lib/branches";

import { serviceAnswersCopy } from "@/lib/serviceAnswersCopy";

type Language = "ar" | "en";
type Topic = "protein" | "groom";

export function ServiceAnswers({ topic, language = "ar" }: { topic: Topic; language?: Language }) {
  const content = serviceAnswersCopy[language][topic];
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
