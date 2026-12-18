/**
 * Owner-approved barber specialty lines (developer file item 15, approved 9 Dec 2026).
 * Written from customers' Google reviews. Arabic only; other barbers keep the default role.
 * Matching is by exact name only (ids from old evidence proved unreliable: there are two "Mohamed"s),
 * so an unknown barber never gets someone else's line.
 */
type BarberIdentity = { id?: number | null; empId?: number | null; name?: string | null; nameAr?: string | null; nameEn?: string | null };

const SPECIALTIES: readonly { names: readonly string[]; line: string }[] = [
  { names: ["زياد", "ziad", "ziyad"], line: "متخصص في التيبر فيد والقصات حسب الستايل اللي تطلبه، وبيسمعك كويس قبل ما يبدأ" },
  { names: ["كريم", "kareem", "karim"], line: "فيد وقصات عصرية باحترافية ودقة، واسمه من أكتر الأسامي اللي العملاء بيرشّحوها" },
  { names: ["محمد شعبان", "mohamed shaaban", "mohamed shaban", "mohammed shaaban"], line: "صبور وبيهتم بأدق التفاصيل، ومناسب لو أول مرة تجرّب ستايل جديد" },
  { names: ["يوسف", "yousef", "youssef", "yousif", "yusuf"], line: "تيبر فيد وتظبيط الدقن" },
  { names: ["عمر", "omar"], line: "فاهم شغله ومحترف، والعملاء بيرجعوله تاني" },
  { names: ["محمود", "mahmoud", "mahmod"], line: "شغل احترافي ونضافة وتعقيم للأدوات" },
];

const normalize = (value: string | null | undefined) =>
  // Casher names can use punctuation as a separator (e.g. "محمد.شعبان").
  (value ?? "").toLowerCase().replace(/[._\-]+/g, " ").replace(/\s+/g, " ").trim().replace(/[أإآ]/g, "ا");

export function barberSpecialty(barber: BarberIdentity | null | undefined, lang: "ar" | "en"): string | null {
  if (!barber || lang !== "ar") return null;
  const names = [barber.nameAr, barber.nameEn, barber.name].map(normalize).filter(Boolean);
  const match = SPECIALTIES.find(entry => names.some(name => entry.names.some(candidate => normalize(candidate) === name)));
  return match?.line ?? null;
}

/** Specialty line → API job title → default "professional barber". */
export function barberRoleLine(barber: (BarberIdentity & { job?: string | null }) | null | undefined, lang: "ar" | "en"): string {
  return barberSpecialty(barber, lang) || barber?.job?.trim() || (lang === "ar" ? "حلاق محترف" : "Professional barber");
}
