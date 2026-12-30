"use client";
import { useMemo } from "react";
import { CalendarCheck, Check, Coins, Scissors, Wallet } from "lucide-react";
import type { ClubSchool } from "@/lib/club/clubSchool";
import { THEME, type Action, type StudentKind } from "./studentTheme";

/** Pieces of the school page: the stadium, the steps, the perks and the next step for a school member. */
type Kind = StudentKind;
const ar = (n: number) => n.toLocaleString("ar-EG");
const BOOK = "/book";

/** Seats in five rows of an arc, front row first. Lit seats are active classmates. */
function seatLayout() {
  const rows = [12, 16, 20, 24, 28];
  const out: { x: number; y: number; a: number }[] = [];
  rows.forEach((count, row) => {
    const radius = 64 + row * 21;
    for (let i = 0; i < count; i++) {
      // Seats fill from the right, the way the page reads.
      const a = 2 * Math.PI - (Math.PI * (i + 0.5)) / count;
      out.push({ x: 180 + radius * Math.cos(a), y: 184 + radius * Math.sin(a), a: (a * 180) / Math.PI + 90 });
    }
  });
  return out;
}

export function Stadium({ active, nextAt, me }: { active: number; nextAt: number | null; me: boolean }) {
  const seats = useMemo(() => seatLayout(), []);
  const lit = Math.min(active, seats.length);
  const goal = nextAt ? Math.min(nextAt, seats.length) : null;
  return <svg viewBox="0 0 360 200" role="img" aria-label={`${ar(active)} طالب نشط في المدرّج`} className="mx-auto mt-2 w-full max-w-[25rem]" data-testid="club-school-stadium">
    <defs>
      <radialGradient id="cc-pitch" cx="50%" cy="100%" r="80%"><stop offset="0%" stopColor="#2f5a3a" /><stop offset="100%" stopColor="#163020" /></radialGradient>
      <filter id="cc-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
    </defs>
    <path d="M118 184 A62 62 0 0 1 242 184 Z" fill="url(#cc-pitch)" />
    <path d="M150 184 A30 30 0 0 1 210 184" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="1.5" />
    <text x="180" y="176" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff6ea" letterSpacing="1">CUT CLUB</text>
    {seats.map((s, i) => {
      const on = i < lit;
      const mine = me && i === 0 && on;
      const target = goal !== null && i >= lit && i < goal;
      return <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.a.toFixed(1)})`}>
        {on && <rect x="-6" y="-5" width="12" height="10" rx="3" fill={mine ? "#7fe0e8" : "#f5c451"} opacity=".55" filter="url(#cc-glow)" />}
        <rect x="-5" y="-4" width="10" height="8" rx="2.5"
          fill={mine ? "#7fe0e8" : on ? "#f5c451" : "#2f2229"}
          stroke={target ? "#f5c451" : on ? "#b07a1e" : "#4a3640"} strokeOpacity={target ? 0.8 : 1} strokeWidth={target ? 1.2 : 0.8}
          strokeDasharray={target ? "2 1.5" : undefined} />
      </g>;
    })}
  </svg>;
}


export function Steps({ at, kind }: { at: 1 | 2 | 3; kind: Kind }) {
  const t = THEME[kind];
  const items = [kind === "UNIVERSITY" ? "دخلت الجروب" : "اخترت المدرسة", "ورّي الكارنيه للكاشير", "خصمك يشتغل"];
  return <ol className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-steps">
    {items.map((label, i) => {
      const n = i + 1, done = n < at, now = n === at;
      return <li key={label} className={"rounded-2xl border p-2.5 text-center " + (now ? t.step : done ? "border-[#58cc7a]/50 bg-[#58cc7a]/10" : "border-white/10 bg-black/20")}>
        <span className={"mx-auto grid h-7 w-7 place-items-center rounded-full text-[13px] font-black " + (done ? "bg-[#58cc7a] text-[#0b2a15]" : now ? t.chip : "bg-white/10 " + t.soft)}>
          {done ? <Check size={15} aria-hidden="true" /> : ar(n)}</span>
        <span className={"mt-1.5 block text-[12.5px] font-bold leading-5 " + (now || done ? "" : t.soft)}>{label}</span>
      </li>;
    })}
  </ol>;
}

export function Perks({ kind, data }: { kind: Kind; data: ClubSchool }) {
  const t = THEME[kind];
  const tile = "rounded-2xl p-2.5 text-center " + t.panel;
  return <ul className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-perks">
    <li className={tile}><Scissors size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.services.length ? data.services.map((x) => x.name).join(" أو ") : "الخدمات المختارة"}</span></li>
    <li className={tile}><CalendarCheck size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">مرة في اليوم</span></li>
    <li className={tile}><Wallet size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.capEgp ? `لحد ${ar(data.capEgp)} ج في الزيارة` : "على الفاتورة"}</span></li>
    <li className={"col-span-3 flex items-center justify-center gap-2 rounded-2xl p-2 text-[13px] font-bold " + t.panel + " " + t.accentText}>
      <Coins size={15} aria-hidden="true" /> وبتكسب كوينز على اللي بتدفعه زي أي زيارة</li>
  </ul>;
}

/** The one thing a school member should do now. */
export function schoolNextStep(data: ClubSchool, share: () => void): { title: string; body: string; action: Action; secondary?: Action } {
  const l = data.school!.level;
  const book: Action = { label: "احجز زيارتك", href: BOOK, testId: "club-school-book" };
  const invite: Action = { label: "ادعي زمايلك", onClick: share, testId: "club-school-share" };
  if (data.status === "PENDING") return { title: "ورّي كارنيه المدرسة للكاشير", body: "في زيارتك الجاية. ساعتها تتحسب في المدرّج، وتاخد خصم المدرسة لو فتح.", action: book, secondary: { label: "وادعي زمايلك يزوّدوا الخصم", onClick: share } };
  if (data.status === "EXPIRED") return { title: "ورّي كارنيه السنة دي للكاشير", body: "تأكيد السنة اللي فاتت خلص. أول ما الكاشير يشوف الجديد، ترجع تتحسب.", action: book };
  if (!l.open) return { title: `فاضل ${ar(l.next?.membersNeeded ?? 0)} طالب ويفتح الخصم`, body: `الخصم بيفتح عند ${ar(l.next?.members ?? 5)} طلاب متأكدين. ابعت لزمايلك.`, action: invite };
  return { title: `خصمك ${ar(l.percent)}% جاهز`, body: l.next ? `استخدمه في زيارتك الجاية. ولو زاد ${ar(l.next.membersNeeded)} طالب، يبقى ${ar(l.next.percent)}%.` : "استخدمه في زيارتك الجاية.", action: book, secondary: l.next ? { label: "ادعي زمايلك", onClick: share } : undefined };
}

