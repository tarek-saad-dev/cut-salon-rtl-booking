/**
 * Owner-approved barber specialty lines (developer file item 15, approved 9 Dec 2026).
 * Written from customers' Google reviews. Arabic only; other barbers keep the default role.
 * Matching is by exact name only (ids from old evidence proved unreliable: there are two "Mohamed"s),
 * so an unknown barber never gets someone else's line.
 */
type BarberIdentity = { id?: number | null; empId?: number | null; name?: string | null; nameAr?: string | null; nameEn?: string | null };

const SPECIALTIES: readonly { names: readonly string[]; line: string; compactAr: string; compactEn: string }[] = [
  { names: ["زياد", "ziad", "ziyad"], line: "متخصص في التيبر فيد والقصات حسب الستايل اللي تطلبه، وبيسمعك كويس قبل ما يبدأ", compactAr: "تيبر فيد وقصات حسب ستايلك", compactEn: "Taper fades & tailored cuts" },
  { names: ["كريم", "kareem", "karim"], line: "فيد وقصات عصرية باحترافية ودقة، واسمه من أكتر الأسامي اللي العملاء بيرشّحوها", compactAr: "فيد وقصات عصرية دقيقة", compactEn: "Precision fades & modern cuts" },
  { names: ["محمد شعبان", "mohamed shaaban", "mohamed shaban", "mohammed shaaban", "m.shaban"], line: "صبور وبيهتم بأدق التفاصيل، ومناسب لو أول مرة تجرّب ستايل جديد", compactAr: "قصات بصبر واهتمام بالتفاصيل", compactEn: "Patient, detail-focused cuts" },
  { names: ["يوسف", "yousef", "youssef", "yousif", "yusuf"], line: "تيبر فيد وتظبيط الدقن", compactAr: "تيبر فيد وتنسيق اللحية", compactEn: "Taper fades & beard shaping" },
  { names: ["عمر", "omar"], line: "فاهم شغله ومحترف، والعملاء بيرجعوله تاني", compactAr: "قصات احترافية واهتمام بالعميل", compactEn: "Professional cuts & care" },
  { names: ["محمود", "mahmoud", "mahmod"], line: "شغل احترافي ونضافة وتعقيم للأدوات", compactAr: "قصات احترافية ونظافة الأدوات", compactEn: "Professional cuts, clean tools" },
];

const normalize = (value: string | null | undefined) =>
  // Casher names can use punctuation as a separator (e.g. "محمد.شعبان").
  (value ?? "").toLowerCase().replace(/[._\-]+/g, " ").replace(/\s+/g, " ").trim().replace(/[أإآ]/g, "ا");

function findSpecialty(barber: BarberIdentity | null | undefined) {
  if (!barber) return undefined;
  const names = [barber.nameAr, barber.nameEn, barber.name].map(normalize).filter(Boolean);
  return SPECIALTIES.find(entry => names.some(name => entry.names.some(candidate => normalize(candidate) === name)));
}

export function barberSpecialty(barber: BarberIdentity | null | undefined, lang: "ar" | "en"): string | null {
  return lang === "ar" ? findSpecialty(barber)?.line ?? null : null;
}

/** Specialty line → API job title → default "professional barber". */
export function barberRoleLine(barber: (BarberIdentity & { job?: string | null }) | null | undefined, lang: "ar" | "en"): string {
  return barberSpecialty(barber, lang) || barber?.job?.trim() || (lang === "ar" ? "حلاق محترف" : "Professional barber");
}

/** Short booking-only descriptions; preserve the existing full marketing bios above. */
export function bookingBarberRoleLine(barber: (BarberIdentity & { job?: string | null }) | null | undefined, lang: "ar" | "en"): string {
  const match = findSpecialty(barber);
  return lang === "ar"
    ? match?.compactAr ?? "حلاق محترف في قصات الشعر"
    : match?.compactEn ?? "Professional haircuts";
}
