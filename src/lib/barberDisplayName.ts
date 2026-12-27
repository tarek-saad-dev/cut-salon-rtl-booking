/**
 * Customer-facing barber name. Casher sometimes stores separators in names
 * (e.g. "محمد.شعبان"); show them as a space ("محمد شعبان").
 */
export function barberDisplayName(value: string | null | undefined): string | null {
  const cleaned = (value ?? "").replace(/[._]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || null;
}

/** Keep the selected language primary; do not invent a translation or change identity. */
export function resolveBookingBarberName(
  barber: { nameAr?: string | null; nameEn?: string | null; name?: string | null },
  lang: "ar" | "en",
): string {
  const ar = barberDisplayName(barber.nameAr);
  const en = barber.nameEn?.trim() || null;
  const fallback = barberDisplayName(barber.name) || "";
  return (lang === "ar" ? ar || en : en || ar) || fallback;
}
