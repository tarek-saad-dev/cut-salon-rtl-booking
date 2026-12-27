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

type NameRecord={nameAr?:string|null;nameEn?:string|null;name?:string|null};
type ConfirmedName={empId?:number|null;barberName?:string|null;barberNameAr?:string|null;barberNameEn?:string|null};
/** Only use a roster/selected name when its identity matches the server's assignment. */
export function resolveConfirmedBookingBarberName(
 booking:ConfirmedName,
 assigned:({id:number}&NameRecord)|null,
 selectedId:number|null,
 selectedName:string|null,
 lang:"ar"|"en",
):string|null {
 const primary=lang==="en"?booking.barberNameEn?.trim():barberDisplayName(booking.barberNameAr);
 if(primary)return primary;
 const same=assigned&&booking.empId===assigned.id?assigned:null;
 const rosterPrimary=same?(lang==="en"?same.nameEn?.trim():barberDisplayName(same.nameAr)):null;
 if(rosterPrimary)return rosterPrimary;
 const serverFallback=(lang==="en"?barberDisplayName(booking.barberNameAr):booking.barberNameEn?.trim())||booking.barberName?.trim();
 if(serverFallback)return serverFallback;
 if(same){const fallback=resolveBookingBarberName(same,lang);if(fallback)return fallback;}
 if(booking.empId==null||booking.empId===selectedId)return selectedName?.trim()||null;
 return null;
}
