"use client";

import { useBranch } from "@/context/BranchContext";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { useLanguage } from "@/context/LanguageContext";
import { localizeHref } from "@/lib/localizedRoutes";
import { landingCopy } from "@/lib/i18n/landing";
import { tx } from "@/lib/i18n/tx";

function CatalogImage({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <div aria-hidden="true" className="relative h-36 overflow-hidden bg-gradient-to-br from-cut-bronze/30 via-cut-warm-beige/30 to-cut-burgundy/20 sm:h-44">
      {src && !failed && (
        // Catalog images are decorative; the category title provides the context.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" />
      )}
    </div>
  );
}

function catalogImageUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export default function ArabicServicesSection() {
  const { lang, dir } = useLanguage();
  const t = landingCopy.services;
  const { selectedBranch, branches, branchesError, isLoadingBranches } = useBranch();
  const branchCode = selectedBranch?.branchCode ?? branches[0]?.branchCode;
  const [loadError, setLoadError] = useState(false);
  const [catalog, setCatalog] = useState<ServiceCatalogCategory[]>([]);
  const ExploreIcon = lang === "ar" ? ChevronLeft : ChevronRight;

  const money = (value: number) =>
    `${new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-EG", { maximumFractionDigits: 0 }).format(value)} ${tx(t.currency, lang)}`;

  useEffect(() => {
    if (!branchCode) return;
    let cancelled = false;
    setLoadError(false);
    setCatalog([]);
    getServiceCatalog(branchCode)
      .then(data => { if (!cancelled) setCatalog(data); })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [branchCode]);

  const featured = catalog
    .filter((category) => category.services.some((service) => service.isActive && (service.nameAr || service.nameEn)))
    .slice(0, 6);

  const sectionHeading =
    lang === "ar"
      ? "cut-ar-section-heading font-laxr mt-5 max-w-3xl text-[clamp(2.25rem,6vw,4.5rem)] font-normal leading-[1.2] text-cut-black"
      : "mt-5 max-w-3xl font-display text-[clamp(2.25rem,6vw,4.5rem)] font-semibold leading-[1.15] text-cut-black";

  return (
    <section
      id="services"
      className="relative overflow-hidden bg-cut-soft-ivory py-20 text-cut-black md:py-28"
      dir={dir}
    >
      <p
        aria-hidden
        className={`pointer-events-none absolute top-5 text-[clamp(5rem,16vw,14rem)] font-normal text-cut-black/[0.035] ${
          lang === "ar" ? "-right-5 font-laxr" : "-left-5 font-display font-bold"
        }`}
      >
        {tx(t.watermark, lang)}
      </p>
      <div className="relative mx-auto max-w-[1360px] px-[clamp(20px,5vw,80px)]">
        <p className="cut-editorial-label text-cut-burgundy">{tx(t.eyebrow, lang)}</p>
        <h2 className={sectionHeading}>{tx(t.title, lang)}</h2>
        <p className="mt-5 max-w-xl text-base leading-8 text-cut-black/65 md:text-lg">{tx(t.body, lang)}</p>

        {(loadError || branchesError || (!isLoadingBranches && !branchCode)) && (
          <p role="alert">{lang === "ar" ? "تعذر تحميل الخدمات، حاول مرة أخرى لاحقًا" : "Unable to load services. Please try again later."}</p>
        )}
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((category, index) => {
            const active = category.services.filter(
              (service) => service.isActive && (service.nameAr || service.nameEn),
            );
            const fromPrice = active.length ? Math.min(...active.map((service) => service.price)) : null;
            const imageUrl = active.map((service) => catalogImageUrl(service.imageUrl)).find(Boolean) ?? null;
            const dark = index === 0;
            const countLabel =
              active.length === 1
                ? `${active.length} ${tx(t.serviceOne, lang)}`
                : `${active.length} ${tx(t.serviceMany, lang)}`;

            return (
              <article
                key={category.id}
                className={`group flex flex-col overflow-hidden border border-cut-bronze/35 ${
                  dark ? "bg-cut-wine-black text-cut-ivory lg:col-span-2" : "bg-cut-ivory"
                }`}
              >
                <CatalogImage key={imageUrl ?? "fallback"} src={imageUrl} />
                <div className="flex flex-1 flex-col p-6">
                <p
                  className={`text-xs font-bold tracking-[0.22em] ${
                    dark ? "text-cut-warm-beige" : "text-cut-burgundy"
                  }`}
                >
                  {tx(t.cardEyebrow, lang)}
                </p>
                <h3
                  className={`mt-5 text-3xl md:text-4xl ${
                    dark
                      ? lang === "ar"
                        ? "font-laxr font-normal text-cut-ivory"
                        : "font-display font-semibold text-cut-ivory"
                      : lang === "ar"
                        ? "font-laxr font-normal text-cut-black"
                        : "font-display font-semibold text-cut-black"
                  }`}
                >
                  {category.name || tx(t.fallbackCategory, lang)}
                </h3>
                <p className={`mt-4 max-w-sm text-sm leading-7 ${dark ? "text-cut-ivory/70" : "text-cut-black/60"}`}>
                  {countLabel}
                  {fromPrice != null ? ` · ${tx(t.fromPrice, lang)} ${money(fromPrice)}` : ""}
                </p>
                <a
                  href={localizeHref(`/prices#category-${category.id}`, lang)}
                  aria-label={`${tx(t.explore, lang)}: ${category.name || tx(t.fallbackCategory, lang)}`}
                  className={`mt-auto inline-flex min-h-11 items-center gap-2 pt-8 text-sm font-bold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${
                    dark ? "text-cut-warm-beige" : "text-cut-burgundy"
                  }`}
                >
                  {tx(t.explore, lang)} <ExploreIcon className="h-4 w-4" />
                </a>
                </div>
              </article>
            );
          })}

          <article className="flex min-h-[280px] flex-col border border-cut-bronze/35 bg-cut-burgundy p-6 text-cut-ivory md:min-h-[300px]">
            <p className="cut-editorial-label text-cut-warm-beige">{tx(t.groomEyebrow, lang)}</p>
            <h3
              className={`mt-6 text-3xl md:text-4xl ${
                lang === "ar" ? "font-laxr font-normal" : "font-display font-semibold"
              }`}
            >
              {tx(t.groomTitle, lang)}
            </h3>
            <p className="mt-4 text-sm leading-7 text-cut-ivory/70">{tx(t.groomBody, lang)}</p>
            <a
              href={localizeHref("/prices#groom", lang)}
              className="mt-auto inline-flex min-h-11 items-center gap-2 pt-8 font-bold text-cut-warm-beige underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {tx(t.explorePackages, lang)} <ExploreIcon className="h-4 w-4" />
            </a>
          </article>
        </div>
        <a href={localizeHref("/prices", lang)} className="mt-8 inline-flex min-h-11 items-center gap-2 border-b border-cut-burgundy font-bold text-cut-burgundy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cut-burgundy">
          {lang === "ar" ? "كل الخدمات والأسعار" : "All services and prices"} <ExploreIcon className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
