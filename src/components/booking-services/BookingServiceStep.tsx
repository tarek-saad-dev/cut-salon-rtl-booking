"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, Scissors, Search, X } from "lucide-react";
import type {
  BookingService,
  BookingServiceCategory,
  BookingMostPopularSection,
} from "@/lib/booking-api";
import {
  isServiceVisible,
  isCoreService,
} from "@/lib/bookingServiceGroups";
import {
  getQuickPickBadge,
  getServicePresentation,
  isBookingRecommendation,
  resolveMostPopularServices,
  type ServiceBadgeKey,
} from "@/lib/booking/service-presentation";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import BookingCompactServiceCard from "./BookingCompactServiceCard";
import BookingPopularServiceCard from "./BookingPopularServiceCard";
import type { ServiceCategoryFilterId } from "./BookingServiceFilters";
import { arabicCategoryLabel, matchesServiceQuery } from "@/lib/booking/serviceSearch";
import BookingServiceCart from "./BookingServiceCart";
import BookingServiceImage from "./BookingServiceImage";
import { getServiceVisual } from "@/lib/booking/service-visuals";
import { getVisitRecommendations } from "@/lib/booking/visit-recommendations";
import BookingPromoPrice from "@/components/booking/BookingPromoPrice";

export const MOST_POPULAR_FILTER_ID = "most_popular";

export interface BookingServiceStepProps {
  services: BookingService[];
  /** Admin categories from GET /api/public/booking/services (preferred display shape). */
  categories?: BookingServiceCategory[];
  /** Backend `mostPopular` block — enriches the top popular row when present. */
  mostPopular?: BookingMostPopularSection | null;
  selectedIds: number[];
  onCoreSelect: (id: number) => void;
  onToggleService: (id: number) => void;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  totalPrice?: number;
  totalDuration?: number;
  selectedCount?: number;
  onContinue?: () => void;
  onBack?: () => void;
  backLabel?: string;
  /** Restore previously active category filter when returning to this step. */
  initialFilter?: ServiceCategoryFilterId | null;
  onFilterChange?: (filter: ServiceCategoryFilterId) => void;
  /** Hide title/subtitle when the parent already shows them (e.g. book-flow hero). */
  hideIntro?: boolean;
  /** Cross-branch mode can restrict recommendations to a common eligible branch. */
  recommendationAllowed?: (serviceId: number, kind: "replacement" | "addon") => boolean;
}

const BADGE_I18N: Record<ServiceBadgeKey, string> = {
  mostRequested: "service.badgeMostRequested",
  featuredPackage: "service.badgeFeaturedPackage",
  bestValue: "service.badgeBestValue",
  quickService: "service.badgeQuickService",
  recommended: "service.badgeRecommended",
  commonlyAdded: "service.badgeCommonlyAdded",
};

function ServiceCardSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/40 bg-white/35 px-3 py-2.5 animate-pulse">
      <div className="h-11 w-11 shrink-0 rounded-xl bg-[var(--booking-surface)]" />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="h-3.5 w-2/5 rounded bg-[var(--booking-surface)]" />
        <div className="h-2.5 w-1/4 rounded bg-[var(--booking-surface)]" />
      </div>
      <div className="h-[1.125rem] w-[1.125rem] shrink-0 rounded-full bg-[var(--booking-surface)]" />
    </div>
  );
}

function categoryLabel(cat: BookingServiceCategory, lang: "ar" | "en"): string {
  if (lang === "ar") return arabicCategoryLabel(cat.nameAr || cat.name || cat.nameEn || "");
  return (cat.nameEn || cat.name || cat.nameAr || "").trim();
}

/** Fallback when API categories are missing — group flat services by category fields. */
function categoriesFromServices(services: BookingService[]): BookingServiceCategory[] {
  const map = new Map<string, BookingServiceCategory>();
  for (const s of services) {
    const id = (s.categoryId || s.categoryNameEn || s.categoryName || "other").toString();
    const existing = map.get(id);
    if (!existing) {
      map.set(id, {
        id,
        name: s.categoryNameAr || s.categoryName || s.categoryNameEn || id,
        nameAr: s.categoryNameAr ?? s.categoryName,
        nameEn: s.categoryNameEn,
        sortOrder: 999,
        serviceCount: 1,
        services: [s],
      });
    } else {
      existing.services.push(s);
      existing.serviceCount = existing.services.length;
    }
  }
  return [...map.values()];
}

export default function BookingServiceStep({
  services,
  categories: categoriesProp,
  mostPopular: mostPopularProp = null,
  selectedIds,
  onCoreSelect,
  onToggleService,
  isLoading = false,
  isError = false,
  onRetry,
  totalPrice = 0,
  totalDuration = 0,
  selectedCount = 0,
  onContinue,
  onBack,
  backLabel,
  initialFilter = null,
  onFilterChange,
  hideIntro = false,
  recommendationAllowed,
}: BookingServiceStepProps) {
  const { t, lang, dir, format } = useBookingTranslations();
  const categoryPrefix = useId();
  const [addedSignal, setAddedSignal] = useState<{ serviceId: number; nonce: number } | null>(
    null,
  );
  const addedNonceRef = useRef(0);
  const [query, setQuery] = useState("");
  const visible = useMemo(() => services.filter(isServiceVisible), [services]);
  const visibleIds = useMemo(() => new Set(visible.map((s) => s.id)), [visible]);

  const categories = useMemo(() => {
    const source =
      categoriesProp && categoriesProp.length > 0
        ? categoriesProp
        : categoriesFromServices(visible);
    return source
      .map((cat) => {
        const catServices = cat.services.filter(
          (s) => visibleIds.has(s.id) && isServiceVisible(s),
        );
        return { ...cat, services: catServices, serviceCount: catServices.length };
      })
      .filter((cat) => cat.services.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  }, [categoriesProp, visible, visibleIds]);

  const mostPopularServices = useMemo(() => {
    const normalizedBackend =
      mostPopularProp?.services?.length
        ? {
            services: mostPopularProp.services
              .filter((s) => visibleIds.has(s.id) && isServiceVisible(s))
              .sort(
                (a, b) =>
                  (a.popularityRank ?? 999) - (b.popularityRank ?? 999) || a.id - b.id,
              ),
          }
        : null;
    return resolveMostPopularServices(visible, normalizedBackend);
  }, [mostPopularProp, visible, visibleIds]);

  const popularIds = useMemo(
    () => new Set(mostPopularServices.map((s) => s.id)),
    [mostPopularServices],
  );

  /** Popular cards are shortcuts; never remove an eligible category or its services. */
  const sections = useMemo(() => categories.map((cat) => ({
    ...cat,
    label: categoryLabel(cat, lang) || cat.id,
  })), [categories, lang]);

  const [preferredCategory, setPreferredCategory] = useState<ServiceCategoryFilterId | null>(
    initialFilter && initialFilter !== MOST_POPULAR_FILTER_ID ? initialFilter : null,
  );
  const activeCategory = sections.find((cat) => cat.id === preferredCategory) ?? sections[0];
  const activeCategoryId = activeCategory?.id ?? null;
  const categoryPanelId = (id: string) => `${categoryPrefix}-category-${encodeURIComponent(id)}`;

  const selectCategory = (id: ServiceCategoryFilterId) => {
    setPreferredCategory(id);
    onFilterChange?.(id);
  };

  const searchResults = useMemo(() => {
    if (!query.trim()) return null;
    return visible.filter((s) =>
      matchesServiceQuery(query, [
        s.nameAr,
        s.nameEn,
        s.name,
        s.categoryNameAr,
        s.categoryNameEn,
        s.categoryName,
      ]),
    );
  }, [query, visible]);

  const { replacements, addons } = useMemo(
    () => getVisitRecommendations(services, selectedIds, recommendationAllowed),
    [services, selectedIds, recommendationAllowed],
  );

  const selectedServices = useMemo(() => {
    const byId = new Map(visible.map((s) => [s.id, s]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((s): s is BookingService => s != null);
  }, [visible, selectedIds]);

  const servicesScrollRef = useRef<HTMLDivElement>(null);

  const browseServicesFromCart = () => {
    setQuery("");
    const el = servicesScrollRef.current;
    if (!el) return;
    window.requestAnimationFrame(() => {
      el.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const badgeLabel = (service: BookingService) => {
    if (popularIds.has(service.id) && isBookingRecommendation(service)) return t("service.badgeRecommended");
    if (popularIds.has(service.id)) return t("service.badgeMostRequested");
    const key = getQuickPickBadge(service, visible);
    return key ? t(BADGE_I18N[key]) : null;
  };

  const signalAdded = (serviceId: number) => {
    addedNonceRef.current += 1;
    setAddedSignal({ serviceId, nonce: addedNonceRef.current });
  };

  const selectService = (service: BookingService) => {
    if (isCoreService(service)) {
      const already = selectedIds.includes(service.id);
      onCoreSelect(service.id);
      if (!already) signalAdded(service.id);
      return;
    }
    const already = selectedIds.includes(service.id);
    onToggleService(service.id);
    if (!already) signalAdded(service.id);
  };

  const removeOrToggleService = (serviceId: number) => {
    onToggleService(serviceId);
  };

  const selectionTypeFor = (service: BookingService): "radio" | "checkbox" =>
    isCoreService(service) ? "radio" : "checkbox";

  const scrollBottomPadding = onContinue
    ? "pb-[max(7.5rem,calc(env(safe-area-inset-bottom)+6.5rem))] md:pb-6"
    : "pb-4";

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-0 flex-1" dir={dir} aria-busy="true" data-service-step="loading">
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-4">
          {!hideIntro ? (
            <div>
              <div className="h-6 w-48 rounded bg-[var(--booking-surface)] animate-pulse mb-2" />
              <div className="h-3 w-64 rounded bg-[var(--booking-surface)] animate-pulse" />
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-2">
            <ServiceCardSkeleton />
            <ServiceCardSkeleton />
            <ServiceCardSkeleton />
            <ServiceCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center space-y-3" dir={dir} role="alert" aria-live="assertive" data-service-step="error">
        <p className="font-bold text-[var(--booking-text)]">{t("service.loadFailedTitle")}</p>
        <p className="text-sm text-[var(--booking-text-secondary)]">{t("service.loadFailedBody")}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 px-4 rounded-xl bg-[var(--booking-accent)] text-white font-bold text-sm"
          >
            {t("actions.retry")}
          </button>
        ) : null}
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="p-6 text-center" dir={dir} data-service-step="empty">
        <div className="w-16 h-16 rounded-full bg-[var(--booking-surface)] border border-[var(--booking-border)] flex items-center justify-center mx-auto mb-4">
          <Scissors className="w-8 h-8 text-[var(--booking-text-muted)]" />
        </div>
        <p className="text-[var(--booking-text-secondary)] text-sm">{t("service.emptyForBarberBranch")}</p>
      </div>
    );
  }

  const showRecommendations = replacements.length > 0 || addons.length > 0;

  return (
    <div className="flex flex-col min-h-0 flex-1 bg-[var(--booking-bg)]" dir={dir} data-service-step="ready">
      <div
        ref={servicesScrollRef}
        className={`flex-1 overflow-y-auto p-5 md:p-6 space-y-5 ${scrollBottomPadding}`}
        data-services-scroll
      >
        {!hideIntro ? (
          <div>
            <h3 className="text-lg md:text-xl font-heading font-bold text-[var(--booking-text)] mb-0.5">
              {t("service.title")}
            </h3>
            <p className="text-[var(--booking-text-secondary)] text-sm">{t("service.subtitle")}</p>
          </div>
        ) : null}

        {mostPopularServices.length > 0 ? (
          <section
            aria-labelledby="most-popular-heading"
            data-service-category={MOST_POPULAR_FILTER_ID}
            data-most-popular
          >
            <h4
              id="most-popular-heading"
              className="text-[13px] font-bold uppercase tracking-widest text-[var(--booking-text-muted)] mb-2.5"
            >
              {t(mostPopularServices.some(isBookingRecommendation) ? "service.featuredHeading" : "service.filterPopular")}
            </h4>
            <div
              className="grid grid-cols-2 gap-2 sm:grid-cols-2"
              role="radiogroup"
              aria-labelledby="most-popular-heading"
            >
              {mostPopularServices.map((s, i) => (
                <BookingPopularServiceCard
                  key={`popular-${s.id}`}
                  service={s}
                  presentation={getServicePresentation(s, lang)}
                  selected={selectedIds.includes(s.id)}
                  selectionType={selectionTypeFor(s)}
                  onSelect={() => selectService(s)}
                  priorityImage={i === 0}
                  recommended={isBookingRecommendation(s)}
                />
              ))}
            </div>
          </section>
        ) : null}

        {showRecommendations ? (
          <section
            aria-labelledby={`${categoryPrefix}-visit-suggestions`}
            data-visit-recommendations
            className="space-y-2 rounded-2xl border border-[var(--booking-border)] bg-white/45 p-3"
          >
            <h4 id={`${categoryPrefix}-visit-suggestions`} className="text-sm font-heading font-bold text-[var(--booking-text)]">
              {t("service.optionalSuggestions")}
            </h4>
            <p className="text-xs text-[var(--booking-text-secondary)]">{t("service.optionalSuggestionsHint")}</p>
            {replacements.map(service => {
              const presentation = getServicePresentation(service, lang);
              return (
                <button key={service.id} type="button" onClick={() => selectService(service)}
                  data-visit-replacement={service.id}
                  className="flex w-full min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--booking-border)] bg-white/60 px-3 py-2 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--booking-accent)]"
                >
                  <span className="min-w-0 font-semibold text-sm">{t("service.replaceWith", { name: presentation.displayName })}</span>
                  <span className="text-xs text-[var(--booking-text-secondary)] tabular-nums">
                    <BookingPromoPrice amount={service.price} serviceId={service.id} formatPrice={format.price} />
                    <span aria-hidden> · </span>{format.duration(service.durationMinutes)}
                  </span>
                </button>
              );
            })}
            {addons.length > 0 ? (
              <div data-addons-section className="space-y-2">
                <h5 className="text-xs font-semibold text-[var(--booking-text)]">{t("service.optionalExtras")}</h5>
                {addons.map(service => (
                  <BookingCompactServiceCard key={service.id} service={service}
                    presentation={getServicePresentation(service, lang)} selected={false}
                    selectionType="checkbox" onSelect={() => selectService(service)}
                  />
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        <section aria-labelledby="all-services-heading" data-all-services>
          <h4
            id="all-services-heading"
            className="text-[13px] font-bold uppercase tracking-widest text-[var(--booking-text-muted)] mb-3"
          >
            {t("service.allServicesHeading")}
          </h4>

          <label className="relative mb-3 block" data-service-search>
            <span className="sr-only">{t("service.searchPlaceholder")}</span>
            <Search
              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--booking-text-muted)] start-3"
              aria-hidden
            />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("service.searchPlaceholder")}
              className="h-11 w-full rounded-2xl border border-white/60 bg-white/60 ps-9 pe-9 text-[15px] text-[var(--booking-text)] placeholder:text-[var(--booking-text-muted)] shadow-[0_2px_10px_rgba(0,0,0,0.04)] focus:outline-none focus:ring-2 focus:ring-[var(--booking-accent)]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={lang === "ar" ? "امسح البحث" : "Clear search"}
                className="absolute top-1/2 -translate-y-1/2 end-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--booking-text-muted)] hover:bg-black/5"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </label>

          {searchResults ? (
            <div data-service-search-results>
              {searchResults.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--booking-text-secondary)]">
                  {t("service.searchNoResults")}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {searchResults.map((s) => (
                    <BookingCompactServiceCard
                      key={`search-${s.id}`}
                      service={s}
                      presentation={getServicePresentation(s, lang)}
                      selected={selectedIds.includes(s.id)}
                      selectionType={selectionTypeFor(s)}
                      onSelect={() => selectService(s)}
                      badgeLabel={badgeLabel(s)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 sm:gap-3" data-service-filters>
                {sections.map((cat) => {
                  const open = activeCategoryId === cat.id;
                  const pickedHere = new Set(cat.services.filter((service) => selectedIds.includes(service.id)).map((service) => service.id)).size;
                  const count = new Set(cat.services.map((service) => service.id)).size;
                  const icon = getServiceVisual({ service: cat.services[0] });
                  return (
                    <section
                      key={cat.id}
                      data-service-category={cat.id}
                      data-open={open ? "true" : "false"}
                      className="min-w-0"
                    >
                      <button
                        id={`${categoryPanelId(cat.id)}-button`}
                        type="button"
                        data-category-toggle
                        aria-expanded={open}
                        aria-controls={categoryPanelId(cat.id)}
                        onClick={() => selectCategory(cat.id)}
                        className={`relative flex min-h-[5.75rem] h-full w-full min-w-0 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--booking-accent)] focus-visible:ring-offset-2 sm:px-3 ${
                          open
                            ? "border-[var(--booking-accent)] bg-white/85 ring-1 ring-[var(--booking-accent)]/35 shadow-sm"
                            : "border-white/60 bg-white/40 hover:bg-white/70"
                        }`}
                      >
                        <span className="mb-1 block h-7 w-7 shrink-0 overflow-hidden rounded-lg" aria-hidden="true">
                          <BookingServiceImage visual={{ ...icon, image: null }} alt="" fillContainer className="rounded-lg" />
                        </span>
                        {open ? <Check className="absolute start-1 top-1 h-3 w-3 text-[var(--booking-accent)]" strokeWidth={3} aria-hidden="true" /> : null}
                        <span
                          data-category-name
                          className="block w-full break-words text-[12px] leading-tight font-bold text-[var(--booking-text)] sm:text-sm"
                        >
                          {cat.label}
                        </span>
                        <span className="mt-1 block text-[10px] leading-tight text-[var(--booking-text-muted)] sm:text-xs">
                          {t(
                            lang === "ar" && count >= 3 && count <= 10
                              ? "service.categoryCountFew"
                              : "service.categoryCount",
                            { count: String(count) },
                          )}
                        </span>
                        {pickedHere > 0 ? (
                          <span
                            aria-label={lang === "ar" ? `${pickedHere} مختارة` : `${pickedHere} selected`}
                            className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--booking-slot-selected-outline)] px-1 text-[10px] font-bold text-white tabular-nums"
                          >
                            {pickedHere}
                          </span>
                        ) : null}
                      </button>
                    </section>
                  );
                })}
              </div>
              {sections.map((cat) => {
                const open = activeCategoryId === cat.id;
                return (
                  <section
                    key={cat.id}
                    id={categoryPanelId(cat.id)}
                    aria-labelledby={`${categoryPanelId(cat.id)}-button`}
                    hidden={!open}
                    data-category-panel={cat.id}
                    className="mt-4"
                  >
                    {open ? (
                      <>
                        <h5 className="mb-2 text-sm font-bold text-[var(--booking-text)]">
                          {cat.label}
                        </h5>
                        <div className="grid grid-cols-1 gap-2">
                          {[...new Map(cat.services.map((service) => [service.id, service])).values()].map((service) => (
                            <BookingCompactServiceCard
                              key={service.id}
                              service={service}
                              presentation={getServicePresentation(service, lang)}
                              selected={selectedIds.includes(service.id)}
                              selectionType={selectionTypeFor(service)}
                              onSelect={() => selectService(service)}
                              badgeLabel={badgeLabel(service)}
                            />
                          ))}
                        </div>
                      </>
                    ) : null}
                  </section>
                );
              })}
            </>
          )}
        </section>


      </div>

      <BookingServiceCart
        selectedServices={selectedServices}
        totalPrice={totalPrice}
        totalDuration={totalDuration}
        onRemove={removeOrToggleService}
        onBrowseServices={browseServicesFromCart}
        onContinue={onContinue}
        continueDisabled={selectedCount === 0}
        onBack={onBack}
        backLabel={backLabel}
        addedSignal={addedSignal}
      />
    </div>
  );
}
