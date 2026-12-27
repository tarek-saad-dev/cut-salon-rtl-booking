import Link from "next/link";
import { Coins, Gift, Ticket } from "lucide-react";

const copy = {
  ar: {
    eyebrow: "برنامج الولاء من CUT SALON",
    title: "زياراتك مع CUT CLUB",
    intro: "اكتشف الكوينز والقسائم والمكافآت في مساحة عضويتك على CUT CLUB.",
    cta: "ادخل CUT CLUB",
    features: [
      { title: "الكوينز", description: "اجمع كوينز مع زياراتك وتابعها في محفظتك." },
      { title: "القسائم", description: "تجد قسائمك في مساحة عضويتك." },
      { title: "المكافآت", description: "اكتشف المكافآت المتاحة في CUT CLUB." },
    ],
  },
  en: {
    eyebrow: "THE CUT SALON LOYALTY PROGRAM",
    title: "Your visits with CUT CLUB",
    intro: "Discover coins, vouchers and rewards in your CUT CLUB member space.",
    cta: "Enter CUT CLUB",
    features: [
      { title: "Coins", description: "Collect coins with your visits and follow them in your wallet." },
      { title: "Vouchers", description: "Find your vouchers in your member space." },
      { title: "Rewards", description: "Discover the rewards available in CUT CLUB." },
    ],
  },
} as const;

const icons = [Coins, Ticket, Gift];

/** Public presentation only; the destination remains the private member gateway. */
export default function CutClubMarketing({ locale }: { locale: "ar" | "en" }) {
  const content = copy[locale];
  return (
    <section lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="bg-cut-espresso px-6 py-16 font-ui text-cut-ivory sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <p className="text-sm font-bold tracking-wide text-cut-gold">{content.eyebrow}</p>
          <h1 className="mt-4 text-4xl font-black leading-tight sm:text-6xl">{content.title}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-cut-soft-ivory">{content.intro}</p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/club" className="inline-flex min-h-12 items-center justify-center rounded-full bg-cut-gold px-7 py-3 font-bold text-cut-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-ivory">
              {content.cta}
            </Link>
          </div>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          {content.features.map((feature, index) => {
            const Icon = icons[index];
            return <article key={feature.title} className="rounded-2xl border border-cut-bronze/40 bg-cut-surface-elevated p-6">
              <Icon aria-hidden="true" className="h-7 w-7 text-cut-gold" />
              <h2 className="mt-5 text-xl font-bold">{feature.title}</h2>
              <p className="mt-3 leading-7 text-cut-soft-ivory">{feature.description}</p>
            </article>;
          })}
        </div>
      </div>
    </section>
  );
}
