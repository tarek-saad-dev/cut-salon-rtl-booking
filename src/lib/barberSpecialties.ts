/**
 * Owner-approved barber specialty lines (developer file item 15, approved 9 Dec 2026).
 * Written from customers' Google reviews. Arabic only; other barbers keep the default role.
 * Matching is by public employee id or exact name so an unknown barber never gets someone else's line.
 */
type BarberIdentity = { id?: number | null; empId?: number | null; name?: string | null; nameAr?: string | null; nameEn?: string | null };

const SPECIALTIES: readonly { ids: readonly number[]; names: readonly string[]; line: string }[] = [
  { ids: [12], names: ["زياد", "ziad", "ziyad"], line: "متخصص في التيبر فيد والقصات حسب الستايل اللي تطلبه، وبيسمعك كويس قبل ما يبدأ" },
  { ids: [5], names: ["كريم", "kareem", "karim"], line: "فيد وقصات عصرية باحترافية ودقة، واسمه من أكتر الأسامي اللي العملاء بيرشّحوها" },
  { ids: [7], names: ["محمد شعبان", "mohamed shaaban", "mohamed shaban", "mohammed shaaban"], line: "صبور وبيهتم بأدق التفاصيل، ومناسب لو أول مرة تجرّب ستايل جديد" },
  { ids: [], names: ["يوسف", "yousef", "youssef", "yousif", "yusuf"], line: "تيبر فيد وتظبيط الدقن" },
  { ids: [25], names: ["عمر", "omar"], line: "فاهم شغله ومحترف، والعملاء بيرجعوله تاني" },
  { ids: [1188], names: ["محمود", "mahmoud", "mahmod"], line: "شغل احترافي ونضافة وتعقيم للأدوات" },
];

const normalize = (value: string | null | undefined) =>
  (value ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا");

export function barberSpecialty(barber: BarberIdentity | null | undefined, lang: "ar" | "en"): string | null {
  if (!barber || lang !== "ar") return null;
  const id = Number(barber.empId ?? barber.id);
  const names = [barber.nameAr, barber.nameEn, barber.name].map(normalize).filter(Boolean);
  const match = SPECIALTIES.find(entry =>
    (Number.isFinite(id) && entry.ids.includes(id)) || names.some(name => entry.names.some(candidate => normalize(candidate) === name)),
  );
  return match?.line ?? null;
}

/** Specialty line → API job title → default "professional barber". */
export function barberRoleLine(barber: (BarberIdentity & { job?: string | null }) | null | undefined, lang: "ar" | "en"): string {
  return barberSpecialty(barber, lang) || barber?.job?.trim() || (lang === "ar" ? "حلاق محترف" : "Professional barber");
}
