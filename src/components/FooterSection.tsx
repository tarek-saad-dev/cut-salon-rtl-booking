"use client";

import Link from "next/link";
import { MapPin, Phone, ExternalLink, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { localizeHref } from "@/lib/localizedRoutes";
import { branches, publicContact } from "@/lib/branches";
import { landingCopy } from "@/lib/i18n/landing";
import { tx } from "@/lib/i18n/tx";
import OpenStatus from "@/components/OpenStatus";

const FooterSection = () => {
  const { lang, dir } = useLanguage();
  const t = landingCopy.footer;
  const campMapUrl = branches.campCaesar.map;
  const campBookHref = `/book?mode=nearest&branch=${encodeURIComponent(branches.campCaesar.code)}`;

  return (
    <footer id="branches" className="relative bg-cut-black overflow-hidden" dir={dir}>
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-cut-bronze/20 to-transparent" />

      <div className="container px-4 py-14 md:py-20 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 mb-12">
          <div>
            <a href={lang === "en" ? "/en" : "/"} className="flex items-center gap-1.5 select-none group mb-5 w-fit">
              <span className="text-cut-bronze text-lg font-black tracking-widest">—</span>
              <div className="text-center mx-1">
                <span className="text-cut-ivory text-xl font-black tracking-[0.25em] leading-none font-display">
                  CUT
                </span>
                <div className="text-[8px] text-cut-bronze tracking-[0.5em] font-semibold -mt-0.5">
                  SALON
                </div>
              </div>
              <span className="text-cut-bronze text-lg font-black tracking-widest">—</span>
            </a>
            <p className="text-cut-ivory/65 text-sm leading-[1.8] max-w-xs">{tx(t.about, lang)}</p>
            <nav aria-label={lang === "ar" ? "الخدمات" : "Services"} className="mt-5 flex flex-wrap gap-3 text-xs text-cut-warm-beige">
              <Link href={localizeHref("/services", lang)}>{lang === "ar" ? "الخدمات" : "Services"}</Link>
              <Link href={localizeHref("/groom", lang)}>{lang === "ar" ? "تجهيز العريس" : "Groom"}</Link>
              <Link href={localizeHref("/services/hair-protein", lang)}>{lang === "ar" ? "بروتين الشعر" : "Hair protein"}</Link>
              <Link href="/guides">{lang === "ar" ? "أدلة" : "Guides"}</Link>
            </nav>
          </div>

          <div>
            <h4 className="font-heading font-bold text-base text-cut-warm-beige mb-5">
              {tx(t.contactTitle, lang)}
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-cut-espresso border border-cut-bronze/20 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4 text-cut-bronze" />
                </div>
                <div>
                  <p className="text-cut-ivory/65 text-xs mb-0.5">{tx(t.phoneLabel, lang)}</p>
                  <a
                    href={publicContact.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cut-ivory text-sm font-medium hover:text-cut-warm-beige transition-colors"
                    dir="ltr"
                  >
                    {publicContact.whatsappDisplay}
                  </a>
                </div>
              </div>
              {branches.gleem.phone && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-cut-espresso border border-cut-bronze/20 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-cut-bronze" />
                  </div>
                  <div>
                    <p className="text-cut-ivory/65 text-xs mb-0.5">{lang === "ar" ? "تليفون فرع جليم" : "Gleem branch phone"}</p>
                    <a href={`tel:${branches.gleem.phone.telephone}`} className="text-cut-ivory text-sm font-medium hover:text-cut-warm-beige transition-colors" dir="ltr">
                      {branches.gleem.phone.display}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-heading font-bold text-base text-cut-warm-beige mb-5">
              {tx(t.branchesTitle, lang)}
            </h4>
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-cut-espresso border border-cut-bronze/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-cut-bronze" />
                </div>
                <div>
                  <Link href={localizeHref(branches.gleem.path, lang)} className="block text-cut-ivory text-sm font-medium mb-0.5 hover:underline">{tx(t.branchName, lang)}</Link>
                  <p className="text-cut-ivory/65 text-xs leading-relaxed mb-1">
                    {tx(t.branchAddress, lang)}
                  </p>
                  <p className="text-cut-ivory/65 text-xs leading-relaxed mb-1">
                    {lang === "ar" ? branches.gleem.shortHours : branches.gleem.hoursEn}
                    {" "}
                    <OpenStatus branch={branches.gleem} lang={lang === "ar" ? "ar" : "en"} className="font-semibold text-cut-bronze" />
                  </p>
                  <a
                    href={branches.gleem.map}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cut-bronze text-xs hover:text-cut-warm-beige transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {tx(t.mapLink, lang)}
                  </a>
                </div>
              </div>

              {/* Camp Caesar — highlighted branch card */}
              <div className="relative overflow-hidden rounded-xl border border-cut-bronze/35 bg-gradient-to-br from-cut-burgundy/40 via-cut-espresso to-cut-black p-3.5 shadow-[inset_0_1px_0_rgba(212,175,125,0.12)]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -end-6 -top-8 h-24 w-24 rounded-full bg-cut-bronze/15 blur-2xl"
                />
                <div className="relative flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-cut-bronze/40 bg-cut-bronze/15">
                    <Sparkles className="h-4 w-4 text-cut-warm-beige" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <OpenStatus branch={branches.campCaesar} lang={lang === "ar" ? "ar" : "en"} className="font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-cut-bronze" />
                    </div>
                    <Link href={localizeHref(branches.campCaesar.path, lang)} className="block mb-0.5 text-sm font-bold text-cut-ivory hover:underline">
                      {tx(t.campBranchName, lang)}
                    </Link>
                    <p className="mb-1 text-xs leading-relaxed text-cut-ivory/70">
                      {tx(t.campBranchAddress, lang)}
                    </p>
                    <p className="mb-2 text-xs leading-relaxed text-cut-ivory/70">
                      {lang === "ar" ? branches.campCaesar.shortHours : branches.campCaesar.hoursEn}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <a
                        href={campMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-cut-bronze transition-colors hover:text-cut-warm-beige"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {tx(t.mapLink, lang)}
                      </a>
                      <Link
                        href={campBookHref}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-cut-ivory px-3 py-1.5 text-xs font-bold text-cut-black transition hover:bg-cut-warm-beige"
                      >
                        {tx(t.campBookCta, lang)}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-cut-bronze/15 pt-6 text-center">
          <p className="text-cut-ivory/45 text-xs">
            © {new Date().getFullYear()} Cut Salon. {tx(t.rights, lang)}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default FooterSection;
