"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { shouldAvoidSpeculativeWork } from "@/lib/performance/deviceBudget";
import Link from "next/link";
import { Calendar, Zap, Shield, Gem, Clock } from "lucide-react";
import HeroPicture from "./HeroPicture";
import { isFirstSiteVisit } from "@/lib/campaignStorage";
import { getActiveCampaign } from "@/config/campaigns";
import { useLanguage } from "@/context/LanguageContext";
import { landingCopy } from "@/lib/i18n/landing";
import { tx } from "@/lib/i18n/tx";


const HeroBarberStrip = lazy(() => import("./HeroBarberStrip"));

const HeroSection = () => {
  const { lang, dir } = useLanguage();
  const t = landingCopy.hero;
  const [showBarberStrip, setShowBarberStrip] = useState(false);
  const [showLocationTrust, setShowLocationTrust] = useState(false);
  const displayHeading =
    lang === "ar"
      ? "cut-ar-hero-heading font-laxr font-normal leading-[1.05]"
      : "font-display font-semibold leading-[1.05] tracking-tight";

  useEffect(() => {
    if (getActiveCampaign() && isFirstSiteVisit()) {
      setShowLocationTrust(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const sync = () => setShowBarberStrip(desktop.matches && !shouldAvoidSpeculativeWork());
    sync();
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, []);

  const pills = [
    { icon: Shield, title: tx(t.pillProsTitle, lang), sub: tx(t.pillProsSub, lang) },
    { icon: Gem, title: tx(t.pillLuxuryTitle, lang), sub: tx(t.pillLuxurySub, lang) },
    { icon: Clock, title: tx(t.pillTimingTitle, lang), sub: tx(t.pillTimingSub, lang) },
  ];

  return (
    <section
      className="relative min-h-[100svh] md:min-h-screen overflow-hidden hero-gradient cut-grain max-lg:-mt-[var(--cut-mobile-nav-total)] max-lg:pt-[var(--cut-mobile-nav-total)]"
      dir={dir}
      aria-label={tx(t.ariaLabel, lang)}
      data-mobile-nav-overlay
    >
      <div className="absolute inset-0 z-0">
        <HeroPicture />

        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(270deg, rgba(5,5,5,0.98) 0%, rgba(23,4,6,0.88) 35%, rgba(5,5,5,0.55) 65%, rgba(5,5,5,0.25) 100%)",
          }}
        />
        <div className="absolute inset-0 md:hidden bg-[linear-gradient(180deg,rgba(5,5,5,0.55)_0%,rgba(5,5,5,0.35)_40%,rgba(5,5,5,0.82)_100%)]" />
        <div className="absolute inset-0 md:hidden bg-[radial-gradient(circle_at_70%_25%,rgba(74,0,15,0.45),transparent_45%)]" />
        <div className="absolute inset-0 hidden md:block bg-[radial-gradient(circle_at_78%_28%,rgba(74,0,15,0.55),transparent_42%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 md:h-56 bg-gradient-to-t from-cut-black via-cut-black/80 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-24 md:h-32 bg-gradient-to-b from-cut-black/70 to-transparent" />
        <div className="absolute inset-0 cut-vignette pointer-events-none opacity-60 md:opacity-100" />
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{ background: "radial-gradient(circle at 20% 40%, rgba(164,136,121,0.18) 0%, transparent 42%)" }}
        />
      </div>

      <div className="relative z-10 flex flex-col justify-end md:justify-center min-h-[calc(100svh-7.5rem)] md:min-h-[calc(100vh-140px)] pb-6 md:pb-0 pt-4 md:pt-0">
        <div className="w-full flex-1 flex items-end md:items-center">
          <div className="w-full px-5 md:px-12 lg:px-20">
            <div
              className={`flex flex-col items-center lg:items-start text-center max-w-[620px] mx-auto lg:mx-0 gap-3 md:gap-5 ${
                lang === "ar" ? "lg:text-right" : "lg:text-left"
              }`}
            >
              <div
                className="flex flex-col items-center lg:items-start gap-2"
              >
                <span className="cut-editorial-label hidden sm:inline">{tx(t.issueLabel, lang)}</span>
                <div className="flex items-center gap-3">
                  <div className="w-8 md:w-10 h-px bg-gradient-to-l from-cut-bronze to-transparent" />
                  <span className="cut-ar-meta text-cut-warm-beige text-xs md:text-sm font-bold tracking-wide">
                    {tx(t.brandMeta, lang)}
                  </span>
                  <div className="w-8 md:w-10 h-px bg-gradient-to-r from-cut-bronze to-transparent" />
                </div>
                {showLocationTrust && (
                  <p
                    className="text-cut-ivory/40 text-[10px] md:text-[11px] tracking-wide font-display mt-0.5"
                    dir="ltr"
                  >
                    {tx(t.locationTrust, lang)}{" "}
                    <span className="text-cut-bronze/80 font-semibold">{tx(t.locationNew, lang)}</span>
                  </p>
                )}
              </div>

              <h1 className={displayHeading}>
                <span
                  className={`cut-ar-hero-primary block text-[2.15rem] sm:text-[2.4rem] md:text-6xl lg:text-[4.5rem] text-cut-ivory tracking-tight ${
                    lang === "ar" ? "font-laxr" : "font-display"
                  }`}
                >
                  {tx(t.title, lang)}
                </span>
                <span className="mt-3 block font-heading text-sm font-semibold leading-relaxed text-cut-ivory/80 md:text-lg">
                  {lang === "ar" ? "CUT Salon — صالون حلاقة رجالي في جليم وكامب شيزار، الإسكندرية" : "CUT Salon — Men’s barbershop in Gleem and Camp Caesar, Alexandria"}
                </span>
              </h1>

              <p
                className="hidden md:block text-cut-ivory/70 text-sm md:text-base lg:text-lg max-w-md leading-[1.85]"
              >
                {tx(t.body, lang)}
              </p>

              <div
                className={`flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto mt-1 ${
                  lang === "ar" ? "lg:justify-start" : "lg:justify-start"
                }`}
              >
                <Link
                  href="/book"
                  aria-label={tx(t.bookNow, lang)}
                  data-book-now="true"
                  prefetch={false}
                  data-booking-prefetch="true"
                  className="group relative inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-8 py-3.5 rounded-xl font-heading font-bold text-cut-black text-base bg-cut-ivory hover:bg-cut-warm-beige shadow-cut-glow-strong hover:scale-[1.02] active:scale-[0.97] transition-all duration-300 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  {tx(t.bookNow, lang)}
                </Link>
                <Link
                  href="/book?mode=nearest&quick=1"
                  aria-label={tx(t.nearestSlot, lang)}
                  prefetch={false}
                  data-booking-prefetch="true"
                  className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-8 py-3.5 rounded-xl font-heading font-bold text-cut-ivory text-base border border-cut-warm-beige/50 bg-cut-black/35 backdrop-blur-sm hover:bg-cut-warm-beige/10 hover:border-cut-warm-beige transition-all duration-300 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-cut-bronze" />
                  {tx(t.nearestSlot, lang)}
                </Link>
              </div>

              <div className="hidden md:block w-full max-w-md">
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-cut-espresso/60 backdrop-blur-sm border border-cut-bronze/20">
                  <div className="w-2 h-2 rounded-full bg-cut-warm-beige animate-pulse flex-shrink-0" />
                  <p className="text-cut-ivory/55 text-xs flex-1">{tx(t.hint, lang)}</p>
                  <Zap className="w-3 h-3 text-cut-bronze/70 flex-shrink-0" />
                </div>
              </div>

              <div
                className="hidden md:grid grid-cols-3 gap-2 md:gap-3 w-full max-w-md mt-1"
              >
                {pills.map((b) => (
                  <div
                    key={b.title}
                    className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl bg-cut-espresso/50 backdrop-blur-sm border border-cut-bronze/15 hover:border-cut-bronze/35 transition-colors"
                  >
                    <b.icon className="w-4 h-4 text-cut-bronze" />
                    <p className="cut-ar-ui-title text-cut-ivory text-[11px] md:text-xs font-bold leading-tight text-center">
                      {b.title}
                    </p>
                    <p className="cut-ar-meta text-cut-ivory/35 text-[9px] md:text-[10px] leading-tight text-center hidden md:block">
                      {b.sub}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {showBarberStrip ? (
          <Suspense fallback={<div className="hidden md:block w-full pb-5 pt-3 lg:pb-8 lg:pt-5" aria-hidden />}>
            <HeroBarberStrip />
          </Suspense>
        ) : <div className="hidden md:block w-full pb-5 pt-3 lg:pb-8 lg:pt-5" aria-hidden />}
      </div>
    </section>
  );
};

export default HeroSection;
