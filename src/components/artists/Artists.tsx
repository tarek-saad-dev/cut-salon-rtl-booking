"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import BarberPhoto from "@/components/BarberPhoto";
import { barberSpecialty } from "@/lib/barberSpecialties";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import { filterBarbersForPublicDiscovery, listGlobalBarbers, listPublicBranches, resolveBarberDisplayName, resolveBarberPhotoUrl, resolveBookableBranchesForBarber, type PublicBarber, type PublicBranch } from "@/lib/booking-api";

type Language = "ar" | "en";
type State = { status: "loading" | "error"; barbers: PublicBarber[]; branches: PublicBranch[] } | { status: "ready"; barbers: PublicBarber[]; branches: PublicBranch[] };

export default function Artists({ lang, empId, initialData }: { lang: Language; empId?: string; initialData?: { barbers: PublicBarber[]; branches: PublicBranch[] } }) {
  const ar = lang === "ar";
  const base = ar ? "/artists" : "/en/artists";
  const validId = empId === undefined || (/^[1-9]\d*$/.test(empId) && Number.isSafeInteger(Number(empId)));
  const [state, setState] = useState<State>(initialData ? { status: "ready", ...initialData } : { status: "loading", barbers: [], branches: [] });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!validId || (initialData && retry === 0)) return;
    const controller = new AbortController();
    setState({ status: "loading", barbers: [], branches: [] });
    Promise.all([listGlobalBarbers(controller.signal), listPublicBranches(controller.signal)])
      .then(([roster, locations]) => {
        if (controller.signal.aborted) return;
        const branches = locations.data ?? [];
        setState({ status: "ready", branches, barbers: filterBarbersForPublicDiscovery(roster.data ?? [], branches) });
      })
      .catch(() => { if (!controller.signal.aborted) setState({ status: "error", barbers: [], branches: [] }); });
    return () => controller.abort();
  }, [validId, retry, initialData]);
  const artist = empId && state.status === "ready" ? state.barbers.find((b) => b.id === Number(empId)) : undefined;
  const otherLanguage = `${ar ? "/en/artists" : "/artists"}${empId ? `/${encodeURIComponent(empId)}` : ""}`;
  return <main lang={lang} dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-cut-soft-ivory px-5 py-12 text-cut-black sm:px-8 md:py-20">
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm font-bold">
        <Link href={base} className="underline underline-offset-4">{ar ? "فنانو CUT" : "CUT Artists"}</Link>
        <Link href={otherLanguage} hrefLang={ar ? "en" : "ar"} className="underline underline-offset-4">{ar ? "English" : "العربية"}</Link>
      </div>
      <header className="mb-10 mt-10 max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-cut-burgundy">CUT SALON</p>
        <h1 className="mt-3 text-4xl font-black md:text-5xl">{artist ? resolveBarberDisplayName(artist, lang) : empId ? (ar ? "ملف الفنان" : "Artist profile") : (ar ? "تعرف على فناني CUT" : "Meet the CUT Artists")}</h1>
        {!empId && <p className="mt-4 leading-8 text-cut-black/70">{ar ? "تعرف على فريقنا واختر الفنان المناسب لزيارتك القادمة." : "Meet our team and choose an artist for your next visit."}</p>}
      </header>
      {!validId ? <p role="status">{ar ? "رابط الفنان غير صالح." : "This artist link is invalid."}</p> : state.status === "loading" ? <p role="status">{ar ? "جاري تحميل الفنانين…" : "Loading artists…"}</p> : state.status === "error" ? <div role="alert"><p>{ar ? "تعذر تحميل الفنانين مؤقتًا. حاول مرة أخرى." : "Artists are temporarily unavailable. Please try again."}</p><button type="button" className="mt-4 rounded-lg bg-cut-black px-5 py-3 font-bold text-cut-ivory" onClick={() => setRetry((n) => n + 1)}>{ar ? "إعادة المحاولة" : "Try again"}</button></div> : empId ? artist ? <ArtistProfile artist={artist} branches={state.branches} lang={lang} base={base} /> : <p role="status">{ar ? "هذا الفنان غير متاح." : "This artist is unavailable."}</p> : state.barbers.length === 0 ? <p role="status">{ar ? "لا يوجد فنانون متاحون حاليًا." : "No artists are available right now."}</p> : <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{state.barbers.map((b) => <li key={b.id}><Link href={`${base}/${b.id}`} className="group block overflow-hidden rounded-2xl border border-cut-black/10 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cut-burgundy"><div className="aspect-[4/3] overflow-hidden bg-cut-black"><BarberPhoto src={resolveBarberPhotoUrl(b)} name={resolveBarberDisplayName(b, lang)} /></div><div className="p-5"><h2 className="text-xl font-bold group-hover:underline">{resolveBarberDisplayName(b, lang)}</h2><BranchNames artist={b} branches={state.branches} /><p className="mt-3 text-sm font-bold text-cut-burgundy">{ar ? "عرض الملف ←" : "View profile →"}</p></div></Link></li>)}</ul>}
    </div>
  </main>;
}

function BranchNames({ artist, branches }: { artist: PublicBarber; branches: PublicBranch[] }) {
  const { allowedBranches } = resolveBookableBranchesForBarber({ barberProfileBranches: artist.branches, publicBranches: branches });
  return <p className="mt-2 text-sm text-cut-black/65">{allowedBranches.map((b) => b.shortName || b.branchName || b.branchCode).join(" · ")}</p>;
}
function ArtistProfile({ artist, branches, lang, base }: { artist: PublicBarber; branches: PublicBranch[]; lang: Language; base: string }) {
  const ar = lang === "ar";
  const name = resolveBarberDisplayName(artist, lang);
  const specialty = barberSpecialty(artist, lang);
  return <div className="grid gap-8 md:grid-cols-2"><div className="aspect-[4/3] overflow-hidden rounded-2xl bg-cut-black"><BarberPhoto src={resolveBarberPhotoUrl(artist)} name={name} /></div><div><h2 className="text-2xl font-bold">{ar ? "عن الفنان" : "About the artist"}</h2>{artist.job?.trim() && <p className="mt-4">{artist.job}</p>}{specialty && <p className="mt-4 leading-8">{specialty}</p>}<h2 className="mt-6 text-xl font-bold">{ar ? "الفروع" : "Branches"}</h2><BranchNames artist={artist} branches={branches} /><div className="mt-8 flex flex-wrap gap-4"><Link href={buildBookHref({ empId: artist.id })} className="rounded-lg bg-cut-burgundy px-6 py-3 font-bold text-white">{ar ? "احجز مع الفنان" : "Book with this artist"}</Link><Link href={base} className="rounded-lg border border-cut-black/30 px-6 py-3 font-bold">{ar ? "كل الفنانين" : "All artists"}</Link></div></div></div>;
}
