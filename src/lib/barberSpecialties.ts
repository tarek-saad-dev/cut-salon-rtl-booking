/**
 * Compact bilingual versions of the owner-approved review-based specialties.
 * Unknown barbers receive a neutral localized role rather than an invented specialty.
 * Exact normalized names avoid accidentally assigning the wrong Mohamed's specialty.
 */
type BarberIdentity = { id?: number | null; empId?: number | null; name?: string | null; nameAr?: string | null; nameEn?: string | null };

const SPECIALTIES: readonly { names: readonly string[]; ar: string; en: string }[] = [
  { names: ["زياد", "ziad", "ziyad"], ar: "تيبر فيد وقصات حسب ستايلك", en: "Taper fades & tailored cuts" },
  { names: ["كريم", "kareem", "karim"], ar: "فيد وقصات عصرية دقيقة", en: "Precision fades & modern cuts" },
  { names: ["محمد شعبان", "mohamed shaaban", "mohamed shaban", "mohammed shaaban", "m.shaban"], ar: "قصات بصبر واهتمام بالتفاصيل", en: "Patient, detail-focused cuts" },
  { names: ["يوسف", "yousef", "youssef", "yousif", "yusuf"], ar: "تيبر فيد وتنسيق اللحية", en: "Taper fades & beard shaping" },
  { names: ["عمر", "omar"], ar: "قصات احترافية واهتمام بالعميل", en: "Professional cuts & care" },
  { names: ["محمود", "mahmoud", "mahmod"], ar: "قصات احترافية ونظافة الأدوات", en: "Professional cuts, clean tools" },
];

const normalize = (value: string | null | undefined) =>
  // Casher names can use punctuation as a separator (e.g. "محمد.شعبان").
  (value ?? "").toLowerCase().replace(/[._\-]+/g, " ").replace(/\s+/g, " ").trim().replace(/[أإآ]/g, "ا");

export function barberSpecialty(barber: BarberIdentity | null | undefined, lang: "ar" | "en"): string | null {
  if (!barber) return null;
  const names = [barber.nameAr, barber.nameEn, barber.name].map(normalize).filter(Boolean);
  const match = SPECIALTIES.find(entry => names.some(name => entry.names.some(candidate => normalize(candidate) === name)));
  return match?.[lang] ?? null;
}

/** A short localized line for booking; job titles can be in the wrong language. */
export function barberRoleLine(barber: (BarberIdentity & { job?: string | null }) | null | undefined, lang: "ar" | "en"): string {
  return barberSpecialty(barber, lang) || (lang === "ar" ? "حلاق محترف في قصات الشعر" : "Professional haircuts");
}
