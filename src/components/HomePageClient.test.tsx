import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomePageClient from "./HomePageClient";

const language = vi.hoisted(() => ({ lang: "ar", dir: "rtl" }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("@/components/ArabicServicesSection", () => ({ default: () => <section id="services">Service categories</section> }));
vi.mock("@/components/HeroSection", () => ({ default: () => <div>Hero</div> }));
vi.mock("@/components/BarbersSection", () => ({ default: () => <div>Barbers</div> }));
vi.mock("@/components/BookingCTA", () => ({ default: () => <div>Booking</div> }));
vi.mock("@/components/BenefitsSection", () => ({ default: () => <div>Benefits</div> }));
vi.mock("@/components/HowItWorksSection", () => ({ default: () => <div>How it works</div> }));
vi.mock("@/components/FooterSection", () => ({ default: () => <div>Footer</div> }));
vi.mock("@/components/home/DeferredUpcomingBookingsPopup", () => ({ default: () => null }));
vi.mock("@/components/home/NovemberProteinPromo", () => ({ default: () => null }));

describe("localized homepages", () => {
  it.each(["ar", "en"])("keeps the homepage content without service categories in %s", lang => {
    language.lang = lang;
    language.dir = lang === "ar" ? "rtl" : "ltr";
    render(<HomePageClient faqSection={<div>FAQ</div>} />);
    expect(screen.queryByText("Service categories")).not.toBeInTheDocument();
    for (const text of ["Hero", "Barbers", "Booking", "Benefits", "How it works", "FAQ", "Footer"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});
