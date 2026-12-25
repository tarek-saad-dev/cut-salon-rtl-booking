"use client";

import { useEffect, useMemo, useRef } from "react";
import { format as formatDateFns } from "date-fns";
import type { AvailableDay, BarberAvailableDay } from "@/lib/booking-api";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";

type StripDay = AvailableDay | BarberAvailableDay;

interface BookingDayStripProps {
  availableDays: StripDay[];
  selectedDate?: Date;
  onDateSelect: (date: Date) => void;
  /** How many days from today to show in the strip. */
  daysAhead?: number;
  onShowCalendar?: () => void;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** The next couple of weeks in one swipeable row: tap a day and its times show right below. */
export default function BookingDayStrip({
  availableDays,
  selectedDate,
  onDateSelect,
  daysAhead = 14,
  onShowCalendar,
}: BookingDayStripProps) {
  const { lang, dir, format } = useBookingTranslations();
  const ar = lang === "ar";
  const rowRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    const byDate = new Map(availableDays.map((d) => [d.date, d]));
    const today = startOfToday();
    const locale = ar ? "ar-EG" : "en-GB";
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
    const month = new Intl.DateTimeFormat(locale, { month: "short" });
    return Array.from({ length: daysAhead }, (_, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const key = formatDateFns(date, "yyyy-MM-dd");
      const entry = byDate.get(key);
      const label =
        i === 0 ? (ar ? "النهارده" : "Today") : i === 1 ? (ar ? "بكره" : "Tomorrow") : weekday.format(date);
      return {
        key,
        date,
        label,
        dayNum: format.number(date.getDate()),
        monthLabel: month.format(date),
        available: Boolean(entry?.available),
      };
    });
  }, [availableDays, daysAhead, ar, format]);

  const selectedKey = selectedDate ? formatDateFns(selectedDate, "yyyy-MM-dd") : null;

  // Keep the picked day in view when it changes (for example after "all days").
  useEffect(() => {
    if (!selectedKey) return;
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-day="${selectedKey}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [selectedKey]);

  return (
    <div dir={dir} data-day-strip>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-base font-heading font-bold text-[var(--booking-text)]">
          {ar ? "اختار اليوم" : "Pick a day"}
        </h3>
        {onShowCalendar ? (
          <button
            type="button"
            onClick={onShowCalendar}
            className="text-[13px] font-bold text-[var(--booking-accent)] underline-offset-4 hover:underline"
            data-day-strip-calendar
          >
            {ar ? "كل الأيام" : "All days"}
          </button>
        ) : null}
      </div>
      <div
        ref={rowRef}
        role="radiogroup"
        aria-label={ar ? "الأيام" : "Days"}
        className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {days.map((d) => {
          const selected = d.key === selectedKey;
          return (
            <button
              key={d.key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${d.label} ${d.dayNum} ${d.monthLabel}`}
              disabled={!d.available}
              data-day={d.key}
              data-available={d.available ? "true" : "false"}
              onClick={() => onDateSelect(d.date)}
              className={`flex w-[4.25rem] shrink-0 snap-start flex-col items-center gap-0.5 rounded-2xl border py-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--booking-accent)] ${
                selected
                  ? "border-[var(--booking-slot-selected-outline)] bg-[var(--booking-slot-selected-outline)] text-white shadow-[0_6px_18px_rgba(74,0,15,0.18)]"
                  : d.available
                    ? "border-white/60 bg-white/55 text-[var(--booking-text)] active:scale-95"
                    : "border-transparent bg-black/[0.03] text-[var(--booking-text-muted)]/50"
              }`}
            >
              <span className="text-[11px] font-semibold leading-none">{d.label}</span>
              <span className="text-xl font-heading font-black leading-tight tabular-nums">{d.dayNum}</span>
              <span className="text-[11px] leading-none opacity-80">{d.monthLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
