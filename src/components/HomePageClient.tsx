"use client";

import type {ReactNode} from "react";
import HeroSection from "@/components/HeroSection";
import ArabicServicesSection from "@/components/ArabicServicesSection";
import BarbersSection from "@/components/BarbersSection";
import BookingCTA from "@/components/BookingCTA";
import BenefitsSection from "@/components/BenefitsSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import FooterSection from "@/components/FooterSection";
import DeferredUpcomingBookingsPopup from "@/components/home/DeferredUpcomingBookingsPopup";
import NovemberProteinPromo from "@/components/home/NovemberProteinPromo";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Single home composition for all languages.
 * Arabic is the source layout; English is localization (strings + dir), not a separate page.
 */
export default function HomePageClient({campaignPromo,faqSection}:{campaignPromo?:ReactNode;faqSection?:ReactNode}={}) {
  const { lang, dir } = useLanguage();
  return (
    <main className="min-h-screen bg-cut-black" lang={lang} dir={dir}>
      <DeferredUpcomingBookingsPopup />
      {!campaignPromo&&<NovemberProteinPromo />}
      <HeroSection />
      {campaignPromo}
      <ArabicServicesSection />
      <BarbersSection />
      <BookingCTA />
      <BenefitsSection />
      <HowItWorksSection />
      {faqSection}
      <FooterSection />
    </main>
  );
}
