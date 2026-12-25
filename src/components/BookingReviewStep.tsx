"use client";

import type { ReactNode } from "react";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import { BookingNavFooter } from "./BookingNavFooter";

export type ReviewRowId =
  | "branch"
  | "barber"
  | "service"
  | "appointment"
  | "customer";

interface ReviewRowProps {
  id: ReviewRowId;
  label: string;
  onEdit?: () => void;
  children: ReactNode;
}

function ReviewRow({ id, label, onEdit, children }: ReviewRowProps) {
  const { t } = useBookingTranslations();
  return (
    <div className="py-3" data-review-row={id}>
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-[12px] font-medium text-[var(--booking-text-secondary)]">{label}</p>
        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="rounded text-[12px] font-bold text-[var(--booking-accent)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--booking-accent)]"
          >
            {t("actions.edit")}
          </button>
        ) : null}
      </div>
      <div className="text-sm font-medium leading-relaxed text-[var(--booking-text)]">{children}</div>
    </div>
  );
}

/** Torn-paper divider between the visit details and the bill. */
function ReceiptTear() {
  return (
    <div className="relative -mx-4 my-1 md:-mx-5" aria-hidden>
      <div className="mx-4 border-t-2 border-dashed border-[var(--booking-border)] md:mx-5" />
    </div>
  );
}

export interface BookingReviewStepProps {
  branchName: string;
  branchBadge?: ReactNode;
  barberName: string;
  serviceLines: Array<{ name: string; durationLabel?: string; priceLabel?: ReactNode }>;
  /** Small line under the time, for example "after midnight". */
  appointmentNote?: string;
  /** Shown under the service lines, for example gifts from this month's offers. */
  serviceExtra?: ReactNode;
  appointmentDateLabel: string;
  appointmentTimeLabel: string;
  customerName: string;
  customerPhone: string;
  totalDurationLabel: string;
  totalPriceLabel: ReactNode;
  mutationBanner?: ReactNode;
  onEditBranch?: () => void;
  onEditBarber?: () => void;
  onEditService?: () => void;
  onEditAppointment?: () => void;
  onEditCustomer?: () => void;
  onBack?: () => void;
  onConfirm: () => void;
  confirmDisabled?: boolean;
  confirmLoading?: boolean;
}

export default function BookingReviewStep({
  branchName,
  branchBadge,
  barberName,
  serviceLines,
  appointmentDateLabel,
  appointmentTimeLabel,
  appointmentNote,
  serviceExtra,
  customerName,
  customerPhone,
  totalDurationLabel,
  totalPriceLabel,
  mutationBanner,
  onEditBranch,
  onEditBarber,
  onEditService,
  onEditAppointment,
  onEditCustomer,
  onBack,
  onConfirm,
  confirmDisabled,
  confirmLoading,
}: BookingReviewStepProps) {
  const { t, dir } = useBookingTranslations();

  return (
    <div className="flex flex-col min-h-0 flex-1 bg-[var(--booking-bg)]" dir={dir} data-booking-surface="review">
      <div className="p-5 md:p-6 flex-1">
        <h3 className="text-xl font-heading font-bold text-[var(--booking-text)] mb-1">
          {t("review.title")}
        </h3>
        <p className="text-[var(--booking-text-secondary)] text-xs mb-4">{t("review.subtitle")}</p>
        {mutationBanner}

        <div
          className="overflow-hidden rounded-3xl border border-[var(--booking-border)] bg-[var(--booking-bg)] px-4 shadow-[0_10px_30px_rgba(74,0,15,0.06)] md:px-5"
          data-review-receipt
        >
          <ReviewRow id="appointment" label={t("review.appointment")} onEdit={onEditAppointment}>
            <p className="text-[15px] font-semibold">{appointmentDateLabel}</p>
            <p className="mt-0.5 font-heading text-3xl font-black leading-tight tabular-nums">
              {appointmentTimeLabel}
            </p>
            {appointmentNote ? (
              <p className="text-[12px] text-[var(--booking-text-secondary)]">{appointmentNote}</p>
            ) : null}
          </ReviewRow>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--booking-border-subtle)]">
            <ReviewRow id="branch" label={t("branch.label")} onEdit={onEditBranch}>
              {branchBadge ?? branchName}
            </ReviewRow>
            <ReviewRow id="barber" label={t("review.barber")} onEdit={onEditBarber}>
              {barberName}
            </ReviewRow>
          </div>

          <ReceiptTear />

          <ReviewRow id="service" label={t("review.service")} onEdit={onEditService}>
            <ul className="space-y-2.5">
              {serviceLines.map((line, i) => (
                <li key={`${line.name}-${i}`} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-semibold text-[var(--booking-text)]">{line.name}</span>
                    {line.durationLabel ? (
                      <span className="block text-[12px] font-normal text-[var(--booking-text-secondary)]">
                        {line.durationLabel}
                      </span>
                    ) : null}
                  </span>
                  {line.priceLabel ? (
                    <span className="shrink-0 text-end font-semibold tabular-nums">{line.priceLabel}</span>
                  ) : null}
                </li>
              ))}
            </ul>
            {serviceExtra}
          </ReviewRow>

          <div className="space-y-2 border-t border-dashed border-[var(--booking-border)] py-3.5">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-[var(--booking-text-secondary)]">{t("review.durationFinal")}</span>
              <span className="font-semibold text-[var(--booking-text)]">{totalDurationLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[15px] font-bold text-[var(--booking-text)]">{t("review.totalFinal")}</span>
              <span className="text-lg font-black text-[var(--booking-text)]">{totalPriceLabel}</span>
            </div>
          </div>

          <div className="border-t border-[var(--booking-border-subtle)]">
            <ReviewRow id="customer" label={t("review.customerDetails")} onEdit={onEditCustomer}>
              <p>{customerName}</p>
              <p className="mt-0.5 tabular-nums" dir="ltr">
                {customerPhone}
              </p>
            </ReviewRow>
          </div>
        </div>
      </div>

      <BookingNavFooter
        onBack={onBack}
        backLabel={t("actions.editSelections")}
        onContinue={onConfirm}
        continueLabel={t("actions.confirmBooking")}
        continueDisabled={confirmDisabled}
        continueLoading={confirmLoading}
      />
    </div>
  );
}
