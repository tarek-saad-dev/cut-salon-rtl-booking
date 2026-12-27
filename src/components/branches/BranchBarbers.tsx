import { type Branch } from "@/lib/branches";
import { getBookingBarbers, type BookingBarber } from "@/lib/publicBookingApi";
import { barberRoleLine } from "@/lib/barberSpecialties";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import Link from "next/link";

const TIMEOUT_MS = 3000;

async function loadBranchBarbers(branchCode: string): Promise<BookingBarber[] | null> {
  try {
    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), TIMEOUT_MS));
    const result = await Promise.race([getBookingBarbers(branchCode), timeout]);
    if (!result?.ok) return null;
    return result.barbers.filter(barber => barber.isBookableOnline !== false && barber.id > 0);
  } catch {
    return null;
  }
}

/** Barbers currently bookable at this branch (live from Casher), each with the approved specialty line. Hidden if the API is unavailable. */
export default async function BranchBarbers({ branch, language = "ar" }: { branch: Branch; language?: "ar" | "en" }) {
  const en = language === "en";
  const barbers = await loadBranchBarbers(branch.code);
  if (!barbers?.length) return null;
  return (
    <section aria-labelledby="barbers" className="border-t border-cut-bronze/25 py-10">
      <h2 id="barbers" className="text-2xl font-bold text-cut-warm-beige">{en ? `Barbers at ${branch.shortEnglishName}` : `حلاقين فرع ${branch.name}`}</h2>
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {barbers.map(barber => (
          <li key={barber.id} className="rounded-xl border border-cut-bronze/25 bg-cut-espresso p-5">
            <p className="text-lg font-bold" dir="auto">{en ? (barber.nameEn || barber.name || barber.nameAr) : (barber.nameAr || barber.name || barber.nameEn)}</p>
            <p className="mt-2 leading-7 text-cut-ivory/80">{barberRoleLine(barber, language)}</p>
            <Link href={buildBookHref({ mode: "branch", branch: branch.code, empId: barber.id })} className="mt-3 inline-block text-sm font-bold text-cut-warm-beige underline">{en ? `Book with ${barber.nameEn || barber.name || barber.nameAr}` : `احجز مع ${barber.nameAr || barber.name}`}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
