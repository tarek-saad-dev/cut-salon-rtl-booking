"use client";
/**
 * «حجوزاتك» inside CUT CLUB: the customer's coming bookings, with cancel, for the phone number
 * CUT CLUB verified by WhatsApp code. This replaces the bookings list of the old «حسابي» page.
 * The phone comes only from the signed-in session (/api/club/me), never from storage or the page.
 * The preview with sample data makes no request.
 */
import { useClubLanguage } from "./clubLanguage";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import CustomerUpcomingBookings from "@/components/CustomerUpcomingBookings";

type Me = { ok: true; phone: string } | { ok: false };

export default function ClubMemberBookings({ demo = false }: { demo?: boolean }) {
  const {lang,dir,t,locale} = useClubLanguage();
  const [phone, setPhone] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">(demo ? "ready" : "loading");

  useEffect(() => {
    if (demo) return;
    let live = true;
    fetch("/api/club/me", { credentials: "same-origin", cache: "no-store" })
      .then(r => r.json() as Promise<Me>)
      .then(me => {
        if (!live) return;
        if (me.ok && /^01[0125]\d{8}$/.test(me.phone)) { setPhone(me.phone); setState("ready"); }
        else setState("none");
      })
      .catch(() => { if (live) setState("none"); });
    return () => { live = false; };
  }, [demo]);

  if (state === "none") return null;
  return (
    <section data-testid="club-member-bookings" aria-labelledby="club-bookings-title"
      className="overflow-hidden rounded-2xl bg-[#1d1319] ring-1 ring-white/[.06]">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h2 id="club-bookings-title" className="inline-flex items-center gap-2 text-[18px] font-black text-[#fff6ea]">
          <CalendarDays className="h-5 w-5 text-[#f5c451]" aria-hidden="true" />{t("حجوزاتك", "Your bookings")}
        </h2>
        <a href="/book" className="inline-flex min-h-10 items-center rounded-xl bg-[#f5c451] px-4 text-[14px] font-black text-[#2a1606] shadow-[0_3px_0_#b8860b]">
          {t("احجز","Book")}
        </a>
      </div>
      {demo ? (
        <p className="px-5 pb-5 pt-3 text-[15px] leading-7 text-[#e6d2c2]">
          {t("هنا بتظهر مواعيدك الجاية، وتقدر تلغي أي موعد منها.","Your upcoming appointments appear here. You can cancel them.")}
        </p>
      ) : state === "loading" || !phone ? (
        <div className="mx-5 mb-5 mt-4 h-16 animate-pulse rounded-xl bg-white/[.05]" aria-hidden="true" />
      ) : (
        <div className="pb-3 pt-2">
          <CustomerUpcomingBookings phone={phone} variant="embedded" surface="dark" />
        </div>
      )}
    </section>
  );
}
