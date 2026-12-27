import { cache } from "react";
import { filterBarbersForPublicDiscovery, listGlobalBarbers, listPublicBranches, resolveBarberDisplayName } from "@/lib/booking-api";
import { publicPageMetadata } from "@/lib/seo";

// Share the public roster lookup between metadata and the page during a request.
export const getArtistProfile = cache(async (empId: string) => {
  if (!/^[1-9]\d*$/.test(empId) || !Number.isSafeInteger(Number(empId))) return null;
  try {
    const [roster, locations] = await Promise.all([listGlobalBarbers(), listPublicBranches()]);
    const branches = locations.data ?? [];
    const artist = filterBarbersForPublicDiscovery(roster.data ?? [], branches).find((barber) => barber.id === Number(empId));
    return artist ? { artist, branches } : null;
  } catch {
    return null;
  }
});

export async function artistProfileMetadata(empId: string, lang: "ar" | "en") {
  const profile = await getArtistProfile(empId);
  const path = `${lang === "en" ? "/en" : ""}/artists/${encodeURIComponent(empId)}`;
  const name = profile && resolveBarberDisplayName(profile.artist, lang);
  const title = name ? `${name} | CUT Salon` : lang === "ar" ? "ملف الفنان | CUT Salon" : "Artist profile | CUT Salon";
  const description = name ? (lang === "ar" ? `تعرف على ${name} من فناني CUT Salon.` : `Meet ${name}, a CUT Salon artist.`) : (lang === "ar" ? "تعرف على فناني CUT Salon." : "Meet the artists at CUT Salon.");
  return { ...publicPageMetadata(path, title, description), ...(!profile ? { robots: { index: false, follow: true } } : {}) };
}
