"use client";

import BookingContactAuth from "@/components/book/BookingContactAuth";
import { ExpectedCoinsLine, RebookCard, VoucherEndingNote, useMemberBookingHints } from "@/components/book/MemberBookingHints";
import { readInviteCode, saveInviteCodeFromUrl } from "@/lib/booking/inviteCode";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, MapPin, Scissors, Zap } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookFlowChrome } from "@/components/book/BookFlowChrome";
import { CompactBarberRow } from "@/components/book/CompactBarberRow";
import {
  bookStepVariants,
  stepOrderIndex,
} from "@/components/book/bookStepMotion";
import BranchPicker from "@/components/BranchPicker";
import type { MultiBranchFilter } from "@/components/BookingMultiBranchTimeSlots";
import { BookingNavFooter } from "@/components/BookingNavFooter";
import { useLanguage } from "@/context/LanguageContext";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import { useBookO2Session, type BookO2Step } from "@/hooks/useBookO2Session";
import type { PublicBranch } from "@/lib/booking-api";
import { resolveBookBranchHeroLabel } from "@/lib/booking/branch-label";
import { formatStaleSlotNotice } from "@/lib/bookingV2/recoverStaleSlot";
import type { GroomCartModel } from "@/lib/book-o2/groomHandoff";
import { bookingBarberRoleLine } from "@/lib/barberSpecialties";
import { resolveBookingBarberName } from "@/lib/barberDisplayName";
import { bookingQuoteChanged, quotedServiceLine, validQuoteMoney, validQuoteDuration } from "@/lib/booking/booking-quote";
import { MemberPricingProvider } from "@/context/MemberPricingContext";
import { useBranchEvents } from "@/hooks/useBranchEvents";
import { eventLine, eventSlotBadge, slotVisitTime } from "@/lib/booking/bookingOffers";
import { addBusinessDays, localDateToBusinessDate } from "@/lib/bookingV2/businessDate";
import { QuickBranchChoice } from "@/components/book/QuickBranchChoice";
import BookingPromoPrice from "@/components/booking/BookingPromoPrice";
import OfferGiftLines from "@/components/booking/OfferGiftLines";

// Only mount and load later-stage UI when the session actually reaches it.
const BookingServiceSelect = lazy(() => import("@/components/BookingServiceSelect"));
const NearestBranchFinder = lazy(() => import("@/components/book/NearestBranchFinder"));
const QuickNearestFinder = lazy(() => import("@/components/book/QuickNearestFinder"));
const BookingCalendar = lazy(() => import("@/components/BookingCalendar"));
import BookingDayStrip from "@/components/book/BookingDayStrip";
const BookingTimeSlots = lazy(() => import("@/components/BookingTimeSlots"));
const BookingMultiBranchTimeSlots = lazy(() => import("@/components/BookingMultiBranchTimeSlots"));
const BookingReviewStep = lazy(() => import("@/components/BookingReviewStep"));

function stepIndex(step: BookO2Step, visible: BookO2Step[]) {
  const i = visible.indexOf(step);
  return i >= 0 ? i : 0;
}

export default function BookO2Client() {
  const { lang, dir } = useLanguage();
  const ar = lang === "ar";
  const { format: bookingFormat } = useBookingTranslations();
  const s = useBookO2Session(lang);
  const quoteChanged=!!s.plan&&bookingQuoteChanged(s.plan,s.displayTotalPrice,s.durationMinutes,s.selectedServices,!!s.groomCart);
  const quoteValid=!!s.plan&&validQuoteMoney(s.plan.totalPrice)&&validQuoteDuration(s.plan.totalDurationMinutes);
  const memberHints = useMemberBookingHints();
  const [branchFilter, setBranchFilter] = useState<MultiBranchFilter>("all");
  const [quickBranch,setQuickBranch]=useState("");
  const timeSlotsRef = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();
  const prevStepRef = useRef<BookO2Step>(s.step);
  const [goingBack, setGoingBack] = useState(false);
  // A friend's invite link (?ref=CUT-…): keep the code for the booking and say so once.
  const [invited, setInvited] = useState(false);
  useEffect(() => {
    saveInviteCodeFromUrl(window.location.search);
    setInvited(readInviteCode() != null);
  }, []);

  useEffect(() => {
    const prev = prevStepRef.current;
    if (prev !== s.step) {
      setGoingBack(stepOrderIndex(s.step) < stepOrderIndex(prev));
      prevStepRef.current = s.step;
    }
  }, [s.step]);

  const stepMotion = useMemo(() => {
    if (reduceMotion) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
    }
    return bookStepVariants(s.step, dir === "rtl" ? "rtl" : "ltr", goingBack);
  }, [s.step, dir, goingBack, reduceMotion]);

  const handleDateSelect = useCallback(
    (date: Date) => {
      s.selectDate(date);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          timeSlotsRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      });
    },
    [s.selectDate],
  );

  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const scheduleDays = s.multiBranchDays.length ? s.multiBranchDays : s.days;

  // Open the schedule on the first day that has times, so times show without an extra tap.
  useEffect(() => {
    if (s.step !== "schedule" || s.selectedDate) return;
    const first = scheduleDays.find((d) => d.available);
    if (!first) return;
    const [y, m, d] = first.date.split("-").map(Number);
    if (!y || !m || !d) return;
    s.selectDate(new Date(y, m - 1, d));
  }, [s.step, s.selectedDate, scheduleDays, s.selectDate]);

  const nextAvailableDate = useMemo(() => {
    if (!s.selectedDate) return null;
    const after = s.selectedDate.getTime();
    for (const d of scheduleDays) {
      if (!d.available) continue;
      const [y, m, day] = d.date.split("-").map(Number);
      if (!y || !m || !day) continue;
      const date = new Date(y, m - 1, day);
      if (date.getTime() > after) return date;
    }
    return null;
  }, [s.selectedDate, scheduleDays]);

  const visibleSteps = useMemo(() => {
    if (s.step === "intent") return ["intent", "services", "schedule", "details", "review"] as BookO2Step[];
    if(s.nearestSearch)return ["branch","details","review"] as BookO2Step[];
    if (s.empId) return ["services", "schedule", "details", "review"] as BookO2Step[];
    if (s.mode === "nearest") {
      if (!s.branchCode && (s.step === "branch" || s.step === "intent")) {
        return ["branch", "services", "schedule", "details", "review"] as BookO2Step[];
      }
      return ["services", "schedule", "details", "review"] as BookO2Step[];
    }
    if (!s.branchCode && (s.step === "branch" || s.step === "intent")) {
      return ["branch", "barber", "services", "schedule", "details", "review"] as BookO2Step[];
    }
    return ["barber", "services", "schedule", "details", "review"] as BookO2Step[];
  }, [s.step, s.empId, s.mode, s.branchCode,s.nearestSearch]);

  const idx = stepIndex(s.step, visibleSteps);

  const publicBranches: PublicBranch[] = (s.branches || []).map((b) => ({
    branchCode: b.branchCode,
    branchName: b.branchName || b.branchCode,
    shortName: b.branchName || b.branchCode,
    address: null,
    phone: null,
    timeZone: "Africa/Cairo",
  }));

  const nearestBranches=useMemo(()=>s.branches.map(b=>({branchCode:b.branchCode,branchName:b.branchName||b.branchCode,timezone:b.timeZone??""})),[s.branches]);

  const goBack = () => {
    s.goBack();
  };
  const quickBusy=s.confirmStatus==="planning"||s.confirmStatus==="creating"||s.quickOutcomeUnknown;
  const changeQuickBranch=(code:string)=>{
    if(quickBusy)return;
    setQuickBranch(code);
    if(s.step!=="branch")s.reopenNearestFinder();
  };
  const quickBranchChooser=s.quickNearest?<QuickBranchChoice branches={nearestBranches} value={s.branchCode??quickBranch} onChange={changeQuickBranch} disabled={quickBusy}/>:null;

  const chromeBack =
    s.step === "intent" || (s.quickNearest&&s.step==="branch")
      ? { href: "/" as string | undefined, onBack: undefined as (() => void) | undefined, label: ar ? "العودة للرئيسية" : "Back to home" }
      : { href: undefined, onBack: goBack, label: ar ? "رجوع" : "Back" };

  const title =
    s.step === "intent"
      ? ar
        ? "احجز الآن"
        : "Book now"
      : s.empId && s.barberName
        ? ar
          ? `احجز مع ${s.barberName}`
          : `Book with ${s.barberName}`
        : s.mode === "nearest"
          ? ar
            ? "أقرب ميعاد"
            : "Nearest slot"
          : ar
            ? "احجز الآن"
            : "Book now";

  const multiBranch =
    s.mode === "specific" && !s.branchCode && s.multiBranchSlots.length > 0;

  // Discount events (weekdays / time of day): mark the slots inside one, and price the chosen slot.
  const eventBranches = multiBranch
    ? [...new Set(s.multiBranchSlots.map((x) => x.branchCode))]
    : [s.effectiveBranchCode ? String(s.effectiveBranchCode) : null];
  const branchEvents = useBranchEvents(eventBranches);
  const pickedServiceIds = s.groomCart ? [] : s.serviceIds;
  const selectedBusinessDate = s.selectedDate ? localDateToBusinessDate(s.selectedDate) : null;
  const slotBadge = (slot: { time: string; dayOffset?: number | null; date?: string | null; businessDate?: string | null; branchCode?: string | null }) => {
    const code = (slot.branchCode || (s.effectiveBranchCode ? String(s.effectiveBranchCode) : "")).toUpperCase();
    const events = branchEvents.get(code);
    if (!events?.length || pickedServiceIds.length === 0) return null;
    return eventSlotBadge(events, slotVisitTime(slot, selectedBusinessDate), pickedServiceIds, ar);
  };
  const visit = s.selectedSlot ? slotVisitTime(s.selectedSlot, selectedBusinessDate) : null;

  const desktopOnlyFooter = (node: React.ReactNode) => (
    <div className="hidden md:block">{node}</div>
  );

  const branchHeroLabel = s.branchCode
    ? resolveBookBranchHeroLabel(
        s.branchCode,
        publicBranches.find(
          (b) =>
            String(b.branchCode).toUpperCase() === String(s.branchCode).toUpperCase(),
        )?.branchName,
        lang,
      )
    : undefined;

  return (
    <MemberPricingProvider
      branchCode={s.effectiveBranchCode ? String(s.effectiveBranchCode) : null}
      serviceIds={s.groomCart ? [] : s.serviceIds}
      selectedPrices={s.groomCart ? [] : s.selectedServices.map((x) => ({ id: x.id, price: x.price }))}
      visit={s.groomCart ? null : visit}
    >
    <BookFlowChrome
      backHref={chromeBack.href}
      onBack={chromeBack.onBack}
      backLabel={chromeBack.label}
      footer={s.step === "intent"}
      entryScroll={false}
      heroTitle={title}
      heroBranchLabel={branchHeroLabel}
      heroBranchCode={s.branchCode ?? undefined}
      heroMeta={
        branchHeroLabel
          ? undefined
          : ar
            ? "CUT Salon · الإسكندرية"
            : "CUT Salon · Alexandria"
      }
      stepIndex={idx + 1}
      stepTotal={visibleSteps.length}
      avatarSrc={s.empId ? s.barberImage : null}
      avatarName={s.barberName ?? undefined}
    >
      <div
        className="mx-auto max-w-xl overflow-x-clip px-3 py-3 sm:px-8 md:px-8 md:py-6 [perspective:1200px]"
        dir={dir}
        data-testid="book-o2-shell"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={s.step}
            data-book-step={s.step}
            variants={stepMotion}
            initial="initial"
            animate="animate"
            exit="exit"
            className="origin-top will-change-transform"
            style={{ transformStyle: "preserve-3d" }}
          >
            <Suspense fallback={
              <div aria-busy="true" className="min-h-44 space-y-3">
                <SkeletonRows />
                <p role="status" className="text-center text-sm text-cut-black/60">
                  {ar ? "جارٍ تحميل الخطوة…" : "Loading this step…"}
                </p>
              </div>
            }>
            {s.step === "intent" ? (
              <>
                <RebookCard
                  ar={ar}
                  hints={memberHints}
                  services={s.services}
                  barbers={s.barbers}
                  branches={s.branches}
                  onRebook={s.rebook}
                />
                <VoucherEndingNote ar={ar} hints={memberHints} services={s.services} />
              </>
            ) : null}
            {s.step === "intent" ? (
              <IntentStep
                ar={ar}
                onNearest={s.selectIntentNearest}
                onBranch={s.selectIntentBranch}
                onBarber={s.selectIntentBarber}
              />
            ) : null}

            {s.step === "branch" && s.nearestSearch && s.quickNearest ? (
              <QuickNearestFinder branches={nearestBranches} loadingBranches={s.bootstrapStatus==="idle"||s.bootstrapStatus==="loading"}
                preferredBranch={quickBranch} onBranchChange={changeQuickBranch} onSelect={s.selectNearestResult} requireExplicit={s.nearestSearchNotice}/>
            ) : s.step === "branch" && s.nearestSearch ? (
              <NearestBranchFinder branches={nearestBranches} initialServiceIds={s.serviceIds} loadingBranches={s.bootstrapStatus==="idle"||s.bootstrapStatus==="loading"}
                notice={s.nearestSearchNotice?(ar?"الموعد تغيّر، اختر ميعادًا متاحًا مرة أخرى.":"That time changed. Choose a new available time."):null}
                onSelect={s.selectNearestResult} onChooseBranch={s.chooseBranchInstead}/>
            ) : s.step === "branch" ? (
              <section>
                <h2 className="hidden text-xl font-black text-cut-black md:block">
                  {ar ? "اختار الفرع" : "Choose a branch"}
                </h2>
                <div className="md:mt-5">
                  {s.catalogLoading ? (
                    <SkeletonRows />
                  ) : (
                    <BranchPicker
                      branches={publicBranches}
                      onSelect={(b) => s.selectBranch(b.branchCode)}
                      selectedBranchCode={s.branchCode}
                    />
                  )}
                </div>
                {desktopOnlyFooter(<BookingNavFooter onBack={goBack} />)}
              </section>
            ) : null}

            {s.step === "barber" ? (
              <section>
                <h2 className="hidden text-xl font-black text-cut-black md:block">
                  {ar ? "اختار حلاقك" : "Choose your barber"}
                </h2>
                <div className="space-y-2 md:mt-5">
                  {s.catalogLoading ? (
                    <SkeletonRows compact />
                  ) : (
                    s.barbers
                      .filter((b) => b.isBookableOnline !== false && b.id > 0)
                      .filter((b) => {
                        if (!s.branchCode) return true;
                        const codes = (b.branches ?? []).map((x) =>
                          String(x.branchCode || "").toUpperCase(),
                        );
                        if (codes.length === 0) return true;
                        return codes.includes(String(s.branchCode).toUpperCase());
                      })
                      .map((b) => (
                        <CompactBarberRow
                          key={b.id}
                          dir={dir === "rtl" ? "rtl" : "ltr"}
                          name={resolveBookingBarberName(b, lang)}
                          role={bookingBarberRoleLine(b, ar ? "ar" : "en")}
                          imageSrc={b.photoUrl || b.imageUrl}
                          onClick={() => s.selectBarber(b)}
                        />
                      ))
                  )}
                </div>
                {desktopOnlyFooter(<BookingNavFooter onBack={goBack} />)}
              </section>
            ) : null}

            {s.step === "services" ? (
              <section className="flex min-h-0 flex-col md:min-h-[50svh]">
                {invited ? (
                  <p data-invite-banner className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                    {ar
                      ? "جاي بدعوة من صاحبك. لو دي أول زيارة ليك، الخصم بيتطبق عند الكاشير."
                      : "You came with a friend's invite. If this is your first visit, the discount is applied at the salon."}
                  </p>
                ) : null}
                {!s.groomCart && (branchEvents.get(String(s.effectiveBranchCode ?? "").toUpperCase()) ?? []).length ? (
                  <div data-booking-events className="mb-3 space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3">
                    {(branchEvents.get(String(s.effectiveBranchCode ?? "").toUpperCase()) ?? []).slice(0, 3).map((e) => (
                      <p key={e.id} className="text-[13px] font-bold leading-5 text-amber-950">{eventLine(e, ar)}</p>
                    ))}
                    <p className="text-[12px] font-semibold text-amber-900">
                      {ar ? "المواعيد اللي جوه العرض عليها علامة، والخصم بيتحسب لوحده." : "Times inside the offer are marked, and the discount applies by itself."}
                    </p>
                  </div>
                ) : null}
                {!s.groomCart ? (
                  <VoucherEndingNote
                    ar={ar}
                    hints={memberHints}
                    services={s.services}
                    selectedIds={s.serviceIds}
                    onAdd={(id) => { if (!s.serviceIds.includes(id)) s.toggleService(id); }}
                  />
                ) : null}
                {s.catalogLoading || s.groomHydrationStatus === "loading" ? (
                  <SkeletonRows />
                ) : s.groomCart ? (
                  <GroomPackageBookingPanel
                    ar={ar}
                    cart={s.groomCart}
                    error={s.groomHydrationError}
                    onContinue={s.goSchedule}
                    onBack={goBack}
                  />
                ) : (
                  <BookingServiceSelect
                    services={s.services}
                    categories={s.categories}
                    mostPopular={null}
                    selectedIds={s.serviceIds}
                    onCoreSelect={s.selectCoreService}
                    onToggleService={s.toggleService}
                    isLoading={false}
                    isError={s.bootstrapStatus === "error"}
                    totalPrice={s.displayTotalPrice}
                    totalDuration={s.durationMinutes}
                    selectedCount={s.selectedServices.length}
                    onContinue={s.goSchedule}
                    onBack={goBack}
                    backLabel={ar ? "رجوع" : "Back"}
                    hideIntro
                  />
                )}
                {!s.groomCart && s.serviceIds.length === 0
                  ? desktopOnlyFooter(
                      <BookingNavFooter
                        onBack={goBack}
                        backLabel={ar ? "رجوع للخطوة السابقة" : "Back to previous step"}
                      />,
                    )
                  : null}
              </section>
            ) : null}

            {s.step === "schedule" ? (
              <section>
                <h2 className="hidden text-xl font-black text-cut-black md:block">
                  {ar ? "اختار اليوم والوقت" : "Pick date and time"}
                </h2>

                {s.matrixStatus === "loading" ? (
                  <div className="space-y-3 md:mt-6" aria-busy="true">
                    <SkeletonRows />
                    <p className="text-center text-sm text-cut-black/45">
                      {ar ? "بنجهز المواعيد المتاحة…" : "Preparing available times…"}
                    </p>
                  </div>
                ) : null}

                {s.matrixStatus === "error" ? (
                  <p className="mt-3 text-sm text-red-600 md:mt-6" role="alert">
                    {s.matrixError || (ar ? "فشل تحميل المواعيد" : "Could not load availability")}
                  </p>
                ) : null}

                {s.matrixStatus === "empty" ? (
                  <p className="mt-3 text-sm text-cut-black/55 md:mt-6">
                    {ar ? "مفيش مواعيد متاحة حالياً." : "No available times right now."}
                  </p>
                ) : null}

                {s.staleSlotNotice ? (
                  <p className="mt-3 text-sm text-cut-burgundy md:mt-6" role="status">
                    {formatStaleSlotNotice(lang, s.staleSlotNotice)}
                  </p>
                ) : null}

                {s.matrixStatus === "ready" || (s.days.length > 0 && s.matrixStatus !== "error") ? (
                  <div className="md:mt-4">
                    <BookingDayStrip
                      selectedDate={s.selectedDate}
                      onDateSelect={s.selectDate}
                      availableDays={scheduleDays}
                      onShowCalendar={() => setShowFullCalendar((v) => !v)}
                    />
                    {showFullCalendar ? (
                      <BookingCalendar
                        selectedDate={s.selectedDate}
                        onDateSelect={(date) => {
                          setShowFullCalendar(false);
                          handleDateSelect(date);
                        }}
                        availableDays={scheduleDays}
                        isLoading={s.matrixStatus === "loading" && s.days.length === 0}
                        showBranchIndicators={multiBranch}
                        legend={multiBranch}
                      />
                    ) : null}
                    {s.selectedDate ? (
                      <div
                        ref={timeSlotsRef}
                        id="book-o2-time-slots"
                        className="scroll-mt-24"
                      >
                        {multiBranch ? (
                          <BookingMultiBranchTimeSlots
                            slots={s.multiBranchSlots}
                            selectedSlot={s.selectedSlot as never}
                            onSelect={(slot) => s.selectSlot(slot)}
                            isLoading={false}
                            branchFilter={branchFilter}
                            onBranchFilterChange={setBranchFilter}
                            allowedBranches={publicBranches}
                            badgeFor={slotBadge}
                          />
                        ) : (
                          <BookingTimeSlots
                            slots={s.slots}
                            selectedTime={s.selectedSlot?.time}
                            selectedSlot={s.selectedSlot}
                            onTimeSelect={s.selectSlot}
                            onNextDay={nextAvailableDate ? () => s.selectDate(nextAvailableDate) : undefined}
                            isLoading={false}
                            badgeFor={slotBadge}
                          />
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {desktopOnlyFooter(
                  <BookingNavFooter
                    onBack={goBack}
                    backLabel={ar ? "رجوع للخدمات" : "Back to services"}
                  />,
                )}
              </section>
            ) : null}

            {s.step === "details" ? (
              <section>
                <h2 className="hidden text-xl font-black text-cut-black md:block">
                  {ar ? "بياناتك" : "Your details"}
                </h2>
                {s.quickNearest&&s.selectedSlot&&s.selectedServices[0] ? <div data-quick-summary className="space-y-2 rounded-2xl border border-cut-black/10 bg-white p-4 mb-3">
                  <p className="font-bold">{ar?"أقرب حلاق متاح":"Nearest available barber"}</p>
                  <p>{s.branchName} · {bookingFormat.date(addBusinessDays(s.selectedSlot.businessDate||localDateToBusinessDate(s.selectedDate!),s.selectedSlot.dayOffset??0))} · {bookingFormat.time(s.selectedSlot.time)}</p>
                  <p>{ar?"حلاقة شعر":"Hair Cut"} · {bookingFormat.duration(s.selectedServices[0].durationMinutes)} · {bookingFormat.price(s.selectedServices[0].price)}</p>
                  <p className="text-xs text-cut-black/65">{ar?"السعر الحالي، هتراجع السعر النهائي قبل التأكيد.":"Current catalog price; review the final quote before confirming."}</p>
                  {quickBranchChooser}
                </div>:null}
                <BookingContactAuth
                  ar={ar}
                  requireVerification={s.quickNearest}
                  name={s.customerName}
                  phone={s.customerPhone}
                  phoneReady={s.isPhoneReady()}
                  setName={s.setCustomerName}
                  setPhone={s.setCustomerPhone}
                  planning={s.confirmStatus === "planning"}
                  onContinue={() => void s.requestPlan()}
                >
                  {s.quickNearest?null:<div>
                    <label className="mb-1 block text-xs font-medium text-cut-black/70" htmlFor="o2-notes">
                      {ar ? "ملاحظات (اختياري)" : "Notes (optional)"}
                    </label>
                    <input
                      id="o2-notes"
                      type="text"
                      value={s.notes}
                      onChange={(e) => s.setNotes(e.target.value)}
                      className="cut-input"
                    />
                  </div>}
                </BookingContactAuth>
                {s.confirmError ? (
                  <p className="mt-3 text-sm text-red-600" role="alert">
                    {s.confirmError}
                  </p>
                ) : null}
                {desktopOnlyFooter(<BookingNavFooter onBack={goBack} />)}
              </section>
            ) : null}

            {s.step === "review" && s.plan ? (
              <>
              {quickBranchChooser}
              <BookingReviewStep
                branchName={s.branchName || String(s.effectiveBranchCode || "")}
                barberName={
                  s.mode === "nearest"
                    ? ar
                      ? "أقرب حلاق"
                      : "Nearest barber"
                    : s.barberName
                }
                serviceLines={
                  s.groomCart
                    ? [
                        {
                          name: `${(ar ? s.groomCart.nameAr || s.groomCart.nameEn : s.groomCart.nameEn || s.groomCart.nameAr) || (s.groomCart.kind === "groom" ? (ar ? "باكدج العريس" : "Groom package") : ar ? "الباكدج" : "Package")} (${s.groomCart.included.length} ${ar ? "خدمات" : "services"})`,
                          durationLabel: quoteChanged?"—":`${s.groomCart.packageDurationMinutes ?? 0} ${ar ? "د" : "m"}`,
                          priceLabel: quoteChanged?(ar?"حسب الإجمالي الجديد":"See updated total"):(
                            <span className="inline-flex items-baseline gap-1.5">
                              {s.groomCart.packageOriginalPrice ? (
                                <span className="text-xs text-cut-black/40 line-through">
                                  {bookingFormat.price(s.groomCart.packageOriginalPrice)}
                                </span>
                              ) : null}
                              <span>{bookingFormat.price(s.groomCart.packagePrice)}</span>
                            </span>
                          ),
                        },
                        ...s.groomCart.addons.map((addon) => ({
                          name: (ar ? addon.nameAr || addon.nameEn : addon.nameEn || addon.nameAr) || `Service ${addon.proId}`,
                          durationLabel: quoteChanged?"—":`${addon.durationMinutes ?? 0} ${ar ? "د" : "m"}`,
                          priceLabel: quoteChanged?(ar?"حسب الإجمالي الجديد":"See updated total"):bookingFormat.price(addon.price),
                        })),
                      ]
                    : s.selectedServices.map((x) => {
                        const quoted=quotedServiceLine(s.plan!,x.id);
                        return {
                          name: (ar ? x.nameAr || x.nameEn : x.nameEn || x.nameAr) || x.name,
                          durationLabel: quoted?bookingFormat.duration(quoted.durationMinutes):"—",
                          priceLabel: !quoted?(ar?"حسب الإجمالي":"See total"):quoteChanged?bookingFormat.price(quoted.price):(
                            <BookingPromoPrice amount={quoted.price} serviceId={x.id} formatPrice={bookingFormat.price} />
                          ),
                        };
                      })
                }
                appointmentDateLabel={
                  s.quickNearest&&s.selectedSlot?.businessDate
                    ? bookingFormat.date(addBusinessDays(s.selectedSlot.businessDate,s.selectedSlot.dayOffset??0))
                    : s.selectedDate
                    ? s.selectedDate.toLocaleDateString(ar ? "ar-EG" : "en-GB", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })
                    : ""
                }
                serviceExtra={
                  s.groomCart ? null : <OfferGiftLines serviceIds={s.serviceIds} formatPrice={bookingFormat.price} />
                }
                appointmentTimeLabel={s.selectedSlot?.time ? bookingFormat.time(s.selectedSlot.time) : ""}
                appointmentNote={
                  (s.selectedSlot?.dayOffset ?? 0) === 1
                    ? ar
                      ? "بعد نص الليل، ضمن مواعيد نفس اليوم"
                      : "After midnight, part of the same working day"
                    : undefined
                }
                customerName={s.customerName}
                customerPhone={s.customerPhone}
                totalDurationLabel={quoteValid?bookingFormat.duration(s.plan.totalDurationMinutes):"—"}
                totalPriceLabel={
                  !quoteValid?"—":quoteChanged?bookingFormat.price(s.plan.totalPrice):
                  <span className="inline-flex flex-col items-end">
                    <BookingPromoPrice
                      amount={s.plan.totalPrice}
                      memberTotal={!s.groomCart}
                      formatPrice={bookingFormat.price}
                    />
                    <ExpectedCoinsLine
                      ar={ar}
                      amount={s.plan.totalPrice}
                      memberTotal={!s.groomCart}
                      hints={memberHints}
                    />
                  </span>
                }
                mutationBanner={<>
                  {quoteChanged&&<p role="status" className="text-sm text-amber-800">{!quoteValid?(ar?"عرض السعر غير مكتمل. ارجع وراجع الموعد والخدمات.":"The quote is incomplete. Review your appointment and services."):(ar?"تم تحديث السعر أو المدة. راجع التفاصيل الجديدة قبل تأكيد الحجز.":"Price or duration updated. Review the updated details before confirming.")}</p>}
                  {s.confirmStatus === "creating" ? (
                    <div className="flex items-center justify-center gap-2 text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {ar ? "جاري تأكيد الحجز…" : "Confirming…"}
                    </div>
                  ) : s.confirmError ? (
                    <p className="text-sm text-red-600">{s.confirmError}</p>
                  ) : null}
                </>}
                onEditService={s.quickNearest?undefined:()=>s.nearestSearch?s.reopenNearestFinder():s.setStep("services")}
                onEditAppointment={s.quickNearest&&quickBusy?undefined:()=>s.nearestSearch?s.reopenNearestFinder(s.quickNearest):s.setStep("schedule")}
                onEditCustomer={s.quickNearest&&quickBusy?undefined:()=>s.setStep("details")}
                onConfirm={() => void s.confirmCreate()}
                confirmDisabled={!quoteValid||s.confirmStatus === "creating"}
                confirmLoading={s.confirmStatus === "creating"}
                onBack={s.quickNearest&&quickBusy?undefined:goBack}
              />
              </>
            ) : null}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </BookFlowChrome>
    </MemberPricingProvider>
  );
}

function IntentStep({
  ar,
  onNearest,
  onBranch,
  onBarber,
}: {
  ar: boolean;
  onNearest: () => void;
  onBranch: () => void;
  onBarber: () => void;
}) {
  const cards = [
    {
      key: "nearest",
      icon: Zap,
      title: ar ? "أقرب ميعاد" : "Nearest slot",
      onClick: onNearest,
    },
    {
      key: "branch",
      icon: MapPin,
      title: ar ? "اختيار فرع" : "Choose a branch",
      onClick: onBranch,
    },
    {
      key: "barber",
      icon: Scissors,
      title: ar ? "اختيار حلاق معين" : "Choose a barber",
      onClick: onBarber,
    },
  ] as const;

  return (
    <section>
      <h2
        className={`hidden text-[1.75rem] font-black leading-tight text-cut-black md:block ${
          ar ? "font-heading" : "font-display"
        }`}
      >
        {ar ? "ازاي تحب تبدأ الحجز؟" : "How would you like to start?"}
      </h2>
      <div className="space-y-2 md:mt-7">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              data-book-intent={card.key}
              onClick={card.onClick}
              className="flex w-full min-h-[3.75rem] items-center gap-3 rounded-xl border border-cut-black/10 bg-cut-ivory/90 px-3 py-2.5 text-start transition hover:border-cut-burgundy/30 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-burgundy md:items-start md:gap-4 md:rounded-2xl md:px-4 md:py-5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cut-bronze/30 bg-cut-warm-paper text-cut-burgundy md:mt-0.5 md:h-11 md:w-11">
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-black text-cut-black md:text-[1.02rem]">
                {card.title}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SkeletonRows({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-2">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`animate-pulse rounded-xl bg-cut-black/5 ${
            compact ? "h-[3.75rem]" : "h-16 md:rounded-2xl"
          }`}
        />
      ))}
    </div>
  );
}

function money(amount: number, ar: boolean) {
  const formatted = amount.toLocaleString("en-US");
  return ar ? `${formatted} ج.م` : `EGP ${formatted}`;
}

function GroomPackageBookingPanel({
  ar,
  cart,
  error,
  onContinue,
  onBack,
}: {
  ar: boolean;
  cart: GroomCartModel;
  error: string | null;
  onContinue: () => void;
  onBack: () => void;
}) {
  const kindLabel =
    cart.kind === "groom" ? (ar ? "باكدج العريس" : "Groom package") : ar ? "الباكدج" : "Package";
  const packageName = ar ? cart.nameAr ?? cart.nameEn ?? kindLabel : cart.nameEn ?? cart.nameAr ?? kindLabel;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <h2 className="hidden text-xl font-black text-cut-black md:block">{kindLabel}</h2>
      <p className="mt-2 text-sm text-cut-black/55 md:mt-3">
        {ar
          ? "السعر من الباكدج نفسه، مش مجموع الخدمات الفردية."
          : "Price comes from the package — not a sum of ala-carte services."}
      </p>

      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <article className="mt-5 rounded-2xl border border-cut-burgundy/20 bg-cut-ivory p-4 md:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-cut-burgundy/70">
              {kindLabel}
            </p>
            <h3 className="mt-1 text-lg font-black text-cut-black">{packageName}</h3>
            <p className="mt-1 text-sm text-cut-black/55">
              {cart.included.length} {ar ? "خدمات مشمولة" : "included services"}
            </p>
          </div>
          <div className="text-end">
            {cart.packageOriginalPrice ? (
              <p className="text-sm font-semibold text-cut-black/40 line-through" data-testid="package-struck-price">
                {money(cart.packageOriginalPrice, ar)}
              </p>
            ) : null}
            <p className="text-lg font-black text-cut-burgundy">{money(cart.packagePrice, ar)}</p>
            {cart.packageOriginalPrice ? (
              <p className="mt-1 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                {ar ? "وفّرت " : "You save "}
                {money(cart.packageOriginalPrice - cart.packagePrice, ar)}
              </p>
            ) : null}
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 border-t border-cut-black/10 pt-3 text-sm text-cut-black/70">
          {cart.included.map((item) => (
            <li key={item.proId}>
              {ar ? item.nameAr ?? item.nameEn : item.nameEn ?? item.nameAr}
            </li>
          ))}
        </ul>
      </article>

      {cart.addons.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm font-bold text-cut-black">{ar ? "إضافات" : "Add-ons"}</p>
          <ul className="mt-2 space-y-2">
            {cart.addons.map((addon) => (
              <li
                key={addon.proId}
                className="flex items-center justify-between rounded-xl border border-cut-black/10 bg-white px-4 py-3 text-sm"
              >
                <span className="font-semibold text-cut-black">
                  {ar ? addon.nameAr ?? addon.nameEn : addon.nameEn ?? addon.nameAr}
                </span>
                <span className="font-black text-cut-burgundy">{money(addon.price, ar)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex items-end justify-between border-t border-cut-black/10 pt-4">
        <div>
          <p className="text-xs text-cut-black/45">
            {cart.totalDurationMinutes} {ar ? "دقيقة" : "min"}
          </p>
          <p className="text-2xl font-black text-cut-black">{money(cart.totalPrice, ar)}</p>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-3 mt-6 border-t border-cut-burgundy/15 bg-cut-soft-ivory/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm md:-mx-8 md:px-8">
        <button
          type="button"
          disabled={Boolean(error)}
          onClick={onContinue}
          className="flex w-full items-center justify-center rounded-2xl bg-cut-burgundy py-3.5 text-[15px] font-black text-cut-ivory shadow-[0_10px_28px_rgba(74,0,15,0.38)] transition hover:bg-cut-burgundy-dark disabled:cursor-not-allowed disabled:bg-cut-burgundy/40 disabled:shadow-none"
        >
          {ar ? "متابعة لاختيار الموعد" : "Continue to schedule"}
        </button>
      </div>
      <div className="mt-3 md:mt-4">
        <BookingNavFooter onBack={onBack} backLabel={ar ? "رجوع" : "Back"} />
      </div>
    </div>
  );
}
