"use client";

import { useEffect, useRef, useState } from "react";
import { useBranch } from "@/context/BranchContext";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpLeft, Check, ChevronLeft, ListOrdered, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { Language } from "@/lib/i18n/types";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getPackages, type ApiPackage } from "@/lib/packagesApi";
import { packageBookHref } from "@/lib/book-o2/groomHandoff";
import {
  normalizeServiceSteps,
  serviceCatalogHasSteps,
  type ServiceStep,
} from "@/lib/serviceStepsApi";
import GroomExperienceBuilder from "@/components/prices/GroomExperienceBuilder";
import ServiceStepsSheet, { type ServiceStepsTarget } from "@/components/prices/ServiceStepsSheet";
import { matchingPricesSnapshot, sanitizePriceCategories, sanitizePricePackages, type PricesSnapshot } from "@/lib/pricesSnapshot";

type Localized = Record<Language, string>;
type Service = {
  id: string;
  name: Localized;
  subtitle?: Localized;
  price: number;
  from?: boolean;
  durationMinutes?: number | null;
  hasSteps?: boolean;
  steps?: ServiceStep[];
};

type PriceSectionData = { id: string; title: Localized; label: Localized; watermark: Localized; description: Localized; theme: "light" | "dark"; services: Service[]; sortOrder?: number };

const t = (value: Localized, language: Language) => value[language];
const localizedCatalogName = (category: ServiceCatalogCategory, language: Language) => category.name || (language === "ar" ? "الخدمات" : "Services");
const catalogTypeLabel = (category: ServiceCatalogCategory) => category.type?.toUpperCase() || "SERVICES";
const formatPrice = (price: number, language: Language, options?: { from?: boolean; prefix?: boolean }) => {
  const amount = new Intl.NumberFormat("en-US").format(price);
  const value = language === "ar" ? `${amount} ج.م` : `EGP ${amount}`;
  const prefixed = options?.prefix ? `+${value}` : value;
  return options?.from ? (language === "ar" ? `يبدأ من ${prefixed}` : `From ${prefixed}`) : prefixed;
};

const packageName = (item: ApiPackage, language: Language) => (language === "ar" ? item.nameAr ?? item.nameEn : item.nameEn ?? item.nameAr) ?? "";
const includeName = (item: ApiPackage["includes"][number], language: Language) => (language === "ar" ? item.nameAr ?? item.name ?? item.nameEn : item.nameEn ?? item.name ?? item.nameAr) ?? "";

function ServiceRow({
  service,
  language,
  dark,
  onOpenSteps,
}: {
  service: Service;
  language: Language;
  dark: boolean;
  onOpenSteps?: (service: Service) => void;
}) {
  const ar = language === "ar";
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b py-5 last:border-b-0 md:gap-8 md:py-6 ${
        dark ? "border-cut-warm-beige/20" : "border-cut-bronze/30"
      }`}
    >
      <div className="min-w-0 text-start">
        <h3 className="text-[1.05rem] font-bold tracking-tight md:text-xl">{t(service.name, language)}</h3>
        {service.subtitle && (
          <p className={`mt-1.5 text-sm leading-6 ${dark ? "text-cut-ivory/65" : "text-cut-black/65"}`}>
            {t(service.subtitle, language)}
          </p>
        )}
        {service.hasSteps && onOpenSteps ? (
          <button
            type="button"
            onClick={() => onOpenSteps(service)}
            className={`mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold transition ${
              dark
                ? "border-cut-bronze/40 bg-cut-bronze/10 text-cut-warm-beige hover:bg-cut-bronze/20"
                : "border-cut-burgundy/25 bg-cut-burgundy/[0.06] text-cut-burgundy hover:bg-cut-burgundy/10"
            }`}
          >
            <ListOrdered className="h-3.5 w-3.5" />
            {ar ? "المراحل والتفاصيل" : "Stages & details"}
          </button>
        ) : null}
      </div>
      <div className="flex items-center gap-3 md:gap-5">
        <span
          aria-hidden="true"
          className={`hidden h-px w-8 bg-gradient-to-l md:block ${dark ? "from-cut-bronze/70 to-transparent" : "from-cut-bronze/80 to-transparent"}`}
        />
        <p
          className={`whitespace-nowrap rounded-md border px-3 py-2 text-base font-black tabular-nums md:px-4 md:text-lg ${
            dark
              ? "border-cut-bronze/35 bg-cut-bronze/10 text-cut-warm-beige"
              : "border-cut-bronze/45 bg-cut-warm-paper text-cut-burgundy"
          }`}
        >
          {formatPrice(service.price, language, { from: service.from })}
        </p>
      </div>
    </div>
  );
}

function PriceSection({
  section,
  language,
  onOpenSteps,
}: {
  section: PriceSectionData;
  language: Language;
  onOpenSteps?: (service: Service) => void;
}) {
  const dark = section.theme === "dark";
  return (
    <section
      id={section.id}
      data-sort={section.sortOrder}
      className={`relative isolate scroll-mt-32 overflow-hidden ${
        dark
          ? "bg-[linear-gradient(135deg,#050505_0%,#170406_100%)] text-cut-ivory"
          : "bg-cut-soft-ivory text-cut-black"
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-px ${dark ? "bg-cut-warm-beige/20" : "bg-cut-bronze/35"}`} />
      <p
        aria-hidden
        className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-heading text-[clamp(5rem,17vw,14rem)] font-black leading-none tracking-tight ${
          dark ? "text-cut-ivory/[0.025]" : "text-cut-burgundy/[0.035]"
        }`}
      >
        {t(section.watermark, language)}
      </p>
      <div className="container relative z-10 px-5 py-20 md:px-8 md:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.74fr_1.26fr] lg:gap-24">
          <div className="lg:pt-2">
            <div className="flex items-center gap-3">
              <span className={`h-px w-10 ${dark ? "bg-cut-bronze" : "bg-cut-burgundy"}`} />
              <p className={`font-display text-xs tracking-[0.3em] ${dark ? "text-cut-bronze" : "text-cut-burgundy"}`}>
                {t(section.label, language)}
              </p>
            </div>
            <h2
              className={`mt-4 text-4xl font-black tracking-tight md:text-6xl ${
                language === "en" ? "font-editorial font-semibold" : ""
              }`}
            >
              {t(section.title, language)}
            </h2>
            <p className={`mt-5 max-w-sm text-base leading-8 ${dark ? "text-cut-ivory/70" : "text-cut-black/70"}`}>
              {t(section.description, language)}
            </p>
          </div>
          <div className={`self-end border-t ${dark ? "border-cut-warm-beige/20" : "border-cut-bronze/30"}`}>
            {section.services.map((service) => (
              <ServiceRow
                key={service.id}
                service={service}
                language={language}
                dark={dark}
                onOpenSteps={onOpenSteps}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StickyCategoryNav({ language, sections }: { language: Language; sections: PriceSectionData[] }) {
  const nav = sections.map((section) => ({ id: section.id, label: section.title })).concat([{ id: "packages", label: { ar: "الباقات", en: "Packages" } }, { id: "groom", label: { ar: "العريس", en: "Groom" } }]);
  return <nav aria-label={language === "ar" ? "تنقل سريع في قائمة الأسعار" : "Price list quick navigation"} className="sticky top-0 z-40 border-y border-cut-bronze/20 bg-cut-black/95 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.24)] backdrop-blur-xl"><div className="scrollbar-hide mx-auto flex max-w-[1200px] divide-x divide-x-reverse divide-cut-bronze/20 overflow-x-auto px-4 md:px-6">{nav.map((item) => <a key={item.id} href={`#${item.id}`} className="shrink-0 px-3 py-2 text-xs font-bold text-cut-ivory/70 transition hover:bg-cut-burgundy/35 hover:text-cut-warm-beige focus:bg-cut-burgundy/35 focus:text-cut-warm-beige focus:outline-none md:px-5">{t(item.label, language)}</a>)}</div></nav>;
}

function SoonNotice({ language, label }: { language: Language; label?: string }) {
  const ar = language === "ar";
  return (
    <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border border-dashed border-cut-bronze/35 bg-cut-black/30 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-cut-bronze/45 bg-cut-burgundy/25">
        <Sparkles className="h-5 w-5 text-cut-bronze" />
      </span>
      <p className="font-editorial text-2xl font-semibold text-cut-warm-beige">{ar ? "قريبًا" : "Soon"}</p>
      <p className="max-w-sm text-sm leading-7 text-cut-ivory/60">{label ?? (ar ? "هنضيف الباقات هنا قريبًا." : "Packages will be added here soon.")}</p>
    </div>
  );
}

function PackageCard({ item, language, branchCode }: { item: ApiPackage; language: Language; branchCode?: string }) {
  return <article className="group relative flex h-full flex-col overflow-hidden bg-cut-soft-black p-6 text-cut-ivory transition hover:bg-cut-wine-black md:p-8"><span aria-hidden className="absolute left-0 top-0 h-16 w-px bg-cut-bronze/80" /><div className="flex items-start justify-between gap-4"><div><p className="font-display text-[11px] tracking-[0.28em] text-cut-bronze">CUT EDIT</p><h3 className={`mt-4 text-2xl font-black ${language === "en" ? "font-editorial font-semibold" : ""}`}>{packageName(item, language)}</h3></div><p className="flex flex-col items-end whitespace-nowrap"><span className="rounded-md border border-cut-bronze/35 bg-cut-bronze/10 px-3 py-2 text-base font-black text-cut-warm-beige">{formatPrice(item.price, language)}</span>{!!item.originalPrice && item.originalPrice > item.price && <span className="mt-1 text-xs text-cut-ivory/45 line-through">{formatPrice(item.originalPrice, language)}</span>}</p></div><p className="mt-4 min-h-12 text-sm leading-7 text-cut-ivory/65">{item.durationMinutes ? (language === "ar" ? `${item.durationMinutes} دقيقة` : `${item.durationMinutes} min`) : ""}</p><ul className="mt-6 space-y-2.5 border-t border-cut-ivory/10 pt-5 text-sm text-cut-ivory/80">{item.includes.map((service) => <li key={service.serviceId} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-cut-bronze" />{includeName(service, language)}</li>)}</ul><a href={packageBookHref(item, branchCode)} className="mt-8 inline-flex items-center gap-1 self-start text-sm font-bold text-cut-warm-beige transition hover:text-cut-ivory">{language === "ar" ? "احجز الباكدج" : "Book package"}{language === "ar" ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</a></article>;
}

export default function PricesClient({ initial, languageOverride }: { initial?: PricesSnapshot; languageOverride?: Language } = {}) {
  const { selectedBranch, branches, isLoadingBranches } = useBranch();
  const branchCode = selectedBranch?.branchCode;
  // Prices are tenant-owned, not branch-owned. Before the user explicitly picks a branch,
  // use one of the already tenant-scoped public branches only as the anonymous tenant identity.
  const catalogBranchCode = branchCode ?? branches?.[0]?.branchCode ?? (isLoadingBranches ? initial?.branchCode : undefined);
  const seed = matchingPricesSnapshot(initial, catalogBranchCode);
  const { lang } = useLanguage();
  const language = languageOverride ?? lang;
  const [stepsTarget, setStepsTarget] = useState<ServiceStepsTarget | null>(null);
  const { data: categories = [], isPending, isError } = useQuery({
    queryKey: ["service-catalog", catalogBranchCode],
    queryFn: ({ signal }) => getServiceCatalog(catalogBranchCode, { signal }).then(sanitizePriceCategories),
    initialData: seed?.categories,
    initialDataUpdatedAt: seed?.fetchedAt,
    enabled: Boolean(catalogBranchCode),
    staleTime: 60_000,
  });
  const { data: regularPackages = [], isPending: isPackagesPending, isError: isPackagesError } = useQuery({
    queryKey: ["packages", "regular", catalogBranchCode],
    queryFn: ({ signal }) => getPackages("regular", catalogBranchCode, { signal }).then(list => sanitizePricePackages(list, "regular")),
    initialData: seed?.regular,
    initialDataUpdatedAt: seed?.fetchedAt,
    enabled: Boolean(catalogBranchCode),
    staleTime: 60_000,
  });
  const catalogSections: PriceSectionData[] = categories.map((category, index) => ({
    id: `category-${category.id}`,
    title: { ar: localizedCatalogName(category, "ar"), en: localizedCatalogName(category, "en") },
    label: { ar: catalogTypeLabel(category), en: catalogTypeLabel(category) },
    watermark: { ar: localizedCatalogName(category, "ar"), en: localizedCatalogName(category, "en").toUpperCase() },
    description: { ar: "خدمات مختارة بعناية لتكمل تجربتك في CUT Salon.", en: "Carefully selected services to complete your CUT Salon experience." },
    theme: index % 2 === 0 ? "light" : "dark",
    sortOrder: category.sortOrder,
    services: category.services.map((service) => {
      const steps = Array.isArray(service.steps) ? normalizeServiceSteps(service.steps) : undefined;
      // Only show the stages CTA when the public catalog actually exposes steps.
      const hasSteps = serviceCatalogHasSteps(service);
      return {
        id: String(service.id),
        name: { ar: service.nameAr || service.nameEn || "خدمة", en: service.nameEn || service.nameAr || "Service" },
        price: service.price,
        durationMinutes: service.durationMinutes,
        hasSteps,
        steps: steps?.length ? steps : undefined,
      };
    }),
  }));
  const pendingCategoryFragment = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (pendingCategoryFragment.current === undefined) {
      const fragment = window.location.hash.slice(1);
      // Let the browser handle targets that were already present on arrival.
      pendingCategoryFragment.current = fragment.startsWith("category-") && !document.getElementById(fragment)
        ? fragment
        : null;
      return;
    }
    const fragment = pendingCategoryFragment.current;
    if (!fragment) return;
    if (window.location.hash.slice(1) !== fragment) {
      pendingCategoryFragment.current = null;
      return;
    }
    const target = document.getElementById(fragment);
    if (target) {
      pendingCategoryFragment.current = null;
      target.scrollIntoView();
    }
  }, [categories]);
  const ar = language === "ar";
  const sideBorder = ar ? "border-r pr-5 md:pr-8" : "border-l pl-5 md:pl-8";
  const arrow = ar ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />;
  const openServiceSteps = (service: Service) => {
    setStepsTarget({
      id: service.id,
      name: service.name,
      price: service.price,
      durationMinutes: service.durationMinutes,
      steps: service.steps,
    });
  };
  return <main className={`overflow-x-clip bg-cut-black ${ar ? "font-body" : "font-body"}`} lang={language} dir={ar ? "rtl" : "ltr"}>
    <section className="hero-gradient cut-grain relative isolate min-h-[640px] overflow-hidden bg-[radial-gradient(circle_at_78%_26%,rgba(117,8,31,0.82),transparent_23%),radial-gradient(circle_at_26%_92%,rgba(74,0,15,0.78),transparent_33%)] max-lg:-mt-[var(--cut-mobile-nav-total)] max-lg:pt-[calc(var(--cut-mobile-nav-total)+1rem)] pt-32 text-cut-ivory md:min-h-[760px] md:pt-44" data-mobile-nav-overlay><div className="absolute -right-24 top-14 h-[29rem] w-[29rem] rounded-full border border-cut-bronze/25 bg-cut-burgundy/35 blur-3xl" /><div className="absolute right-[12%] top-[18%] h-40 w-40 rotate-45 border border-cut-warm-beige/20" /><div className="absolute inset-y-0 right-[18%] hidden w-px bg-gradient-to-b from-transparent via-cut-bronze/65 to-transparent md:block" /><div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(5,5,5,0.78)_0%,rgba(23,4,6,0.48)_48%,rgba(74,0,15,0.16)_100%)]" /><div className="absolute inset-0 cut-vignette" /><div className="absolute -left-24 top-20 h-72 w-72 rounded-full border border-cut-bronze/20 md:h-[30rem] md:w-[30rem]" /><p aria-hidden className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[clamp(4.5rem,17vw,14rem)] font-bold leading-none text-cut-ivory/[0.035]">PRICE LIST</p><div className="container relative z-10 px-5 pb-16 md:px-8"><div className={`max-w-3xl border-cut-bronze/45 ${sideBorder}`}><div className="mb-7 flex items-center gap-3 text-cut-warm-beige"><span className="h-2 w-2 rounded-full bg-cut-bronze shadow-[0_0_18px_rgba(229,188,134,0.8)]" /><span className="h-px w-10 bg-current" /><span className="font-display text-xs tracking-[0.35em]">CUT SALON / 2026</span></div><h1 className={`text-5xl font-black leading-[1.05] tracking-tight drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)] sm:text-6xl md:text-8xl ${ar ? "" : "font-editorial font-semibold"}`}>{ar ? "قائمة الأسعار" : "Price List"}</h1><p className="mt-7 max-w-xl text-lg leading-9 text-cut-ivory/80 md:text-xl">{ar ? "خدمات CUT Salon — الأسعار، الباقات، وتجهيز العريس" : "CUT Salon services — prices, packages, and groom preparation"}</p><div className="mt-10 flex flex-col gap-3 sm:flex-row"><a href="/book" className="inline-flex min-h-12 items-center justify-center gap-2 bg-cut-ivory px-6 py-3.5 font-bold text-cut-black transition hover:bg-cut-soft-ivory">{ar ? "احجز الآن" : "Book Now"}{arrow}</a><a href="#groom" className="inline-flex min-h-12 items-center justify-center gap-2 border border-cut-bronze/50 px-6 py-3.5 font-bold text-cut-ivory transition hover:border-cut-warm-beige hover:bg-cut-burgundy/40">{ar ? "شوف باكدجات العريس" : "View Groom Packages"}<ChevronLeft className={`h-4 w-4 ${ar ? "" : "rotate-180"}`} /></a></div><p className="mt-6 max-w-xl text-sm leading-7 text-cut-ivory/70">{ar ? "محتاج تفاصيل أكتر عن كل سعر؟ اقرا " : "Need the details behind each price? Read "}<a href="/guides/barber-prices-alexandria" className="font-bold text-cut-warm-beige underline decoration-cut-bronze/60 underline-offset-4 transition hover:text-cut-ivory">{ar ? "دليل أسعار الحلاقة في الإسكندرية" : "the Alexandria barber price guide"}</a></p></div></div></section>
    <StickyCategoryNav language={language} sections={catalogSections} />
    {(!initial?.categories || !initial?.regular || !initial?.groom) && <noscript><p className="bg-cut-soft-ivory px-5 py-4 text-center text-cut-black">{ar ? "تعذّر عرض بعض الأسعار حاليًا. تواصل معنا أو فعّل JavaScript للمحاولة مرة أخرى." : "Some prices are unavailable. Contact us or enable JavaScript to retry."}</p></noscript>}
    {isPending && (isLoadingBranches || catalogBranchCode) && <section className="bg-cut-soft-ivory px-5 py-24 text-center text-cut-black"><p className="font-display text-sm tracking-[0.2em] text-cut-burgundy">{ar ? "جارٍ تحميل الخدمات" : "LOADING SERVICES"}</p></section>}
    {(isError || (!catalogBranchCode && !isLoadingBranches)) && <section className="bg-cut-soft-ivory px-5 py-24 text-center text-cut-black"><p className="text-lg font-bold">{ar ? "تعذّر تحميل قائمة الخدمات حاليًا." : "The service list is unavailable right now."}</p></section>}
    {!isPending && !isError && catalogSections.length === 0 && <section className="bg-cut-soft-ivory px-5 py-12 text-center text-cut-black">{ar ? "لا توجد خدمات متاحة للعرض حاليًا." : "No services available right now."}</section>}
    {catalogSections.map((section) => (
      <PriceSection
        key={section.id}
        section={section}
        language={language}
        onOpenSteps={openServiceSteps}
      />
    ))}
    <ServiceStepsSheet
      open={Boolean(stepsTarget)}
      onClose={() => setStepsTarget(null)}
      service={stepsTarget}
      language={language}
      branchCode={catalogBranchCode}
    />
    <section id="packages" className="relative isolate scroll-mt-32 overflow-hidden bg-[radial-gradient(circle_at_18%_10%,rgba(74,0,15,0.48),transparent_34%),#170406] py-20 text-cut-ivory md:py-28"><div className="absolute inset-x-0 top-0 h-px bg-cut-bronze/35" /><p aria-hidden className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-heading text-[clamp(5rem,18vw,14rem)] font-black text-cut-ivory/[0.03]">{ar ? "الباقات" : "PACKAGES"}</p><div className="container relative z-10 px-5 md:px-8"><div className={`flex flex-col gap-6 border-cut-bronze/35 md:flex-row md:items-end md:justify-between ${sideBorder}`}><div className="max-w-2xl"><p className="cut-editorial-label">CURATED EXPERIENCES</p><h2 className={`mt-3 text-4xl font-black md:text-5xl ${ar ? "" : "font-editorial font-semibold"}`}>{ar ? "الباقات" : "Packages"}</h2><p className="mt-4 text-base leading-8 text-cut-ivory/70">{ar ? "اختيارات مختصرة تجمع أكثر الخدمات طلبًا في تجربة واحدة متوازنة." : "Considered combinations that bring our most-requested services into one balanced experience."}</p></div><p className="font-display text-sm tracking-[0.28em] text-cut-bronze">THREE WAYS TO RESET</p></div>{isPackagesPending && (isLoadingBranches || catalogBranchCode) && <p className="mt-10 text-sm text-cut-ivory/60">{ar ? "جارٍ تحميل الباقات..." : "Loading packages..."}</p>}{(isPackagesError || (!catalogBranchCode && !isLoadingBranches)) && <p className="mt-10 text-sm text-cut-ivory/60">{ar ? "تعذّر تحميل الباقات حاليًا." : "Unable to load packages right now."}</p>}{!isPackagesPending && !isPackagesError && regularPackages.length === 0 && <SoonNotice language={language} />}{!isPackagesPending && !isPackagesError && regularPackages.length > 0 && <div className="mt-10 grid gap-px border border-cut-bronze/25 bg-cut-bronze/25 md:grid-cols-3">{regularPackages.map((item) => <PackageCard key={item.packageId} item={item} language={language} branchCode={branchCode} />)}</div>}</div></section>
    <GroomExperienceBuilder language={language} initial={initial} />
    <section className="relative overflow-hidden bg-cut-burgundy px-5 py-20 text-center text-cut-ivory md:py-28"><p aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[clamp(5rem,19vw,15rem)] font-bold text-cut-ivory/[0.05]">CUT</p><div className="relative z-10 mx-auto max-w-2xl"><p className="font-display text-xs tracking-[0.32em] text-cut-warm-beige">YOUR NEXT LOOK</p><h2 className={`mt-4 text-4xl font-black md:text-6xl ${ar ? "" : "font-editorial font-semibold"}`}>{ar ? "جاهز تختار تجربتك؟" : "Ready to choose your experience?"}</h2><div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row"><a href="/book" className="inline-flex min-h-12 items-center justify-center gap-2 bg-cut-ivory px-6 py-3.5 font-bold text-cut-black transition hover:bg-cut-soft-ivory">{ar ? "احجز الآن" : "Book Now"}{arrow}</a><a href="https://wa.me/201012126899" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 border border-cut-ivory/45 px-6 py-3.5 font-bold transition hover:bg-cut-black/20">{ar ? "تواصل معنا" : "Contact Us"}<ArrowUpLeft className="h-4 w-4" /></a></div></div></section>
  </main>;
}
