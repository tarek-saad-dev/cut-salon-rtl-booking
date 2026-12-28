"use client";
import { useEffect, useMemo, useState } from "react";
import { GraduationCap, Search, Share2, Trophy, Users } from "lucide-react";
import type { ClubSchool, ClubSchoolSearch } from "@/lib/club/clubSchool";
import { useClubFun } from "./fun/ClubFunContext";

type Kind = "SCHOOL" | "UNIVERSITY";
type Status = "loading" | "hidden" | "error" | "ready";
const ar = (n: number) => n.toLocaleString("ar-EG");
const kindWord = (k: Kind) => (k === "UNIVERSITY" ? "جامعتك" : "مدرستك");
const kindName = (k: Kind) => (k === "UNIVERSITY" ? "جامعة" : "مدرسة");

const MESSAGES: Record<string, string> = {
  SCHOOL_DISABLED: "المدرسة دي مش متاحة في CUT CLUB.",
  SCHOOL_NAME_INVALID: "اكتب اسم المدرسة أو الجامعة كامل.",
  TOO_MANY_NEW_SCHOOLS: "ضفت مدارس جديدة كتير الشهر ده. اختار من القايمة.",
  CHANGE_AT_CASHIER: "كارنيهك متأكد على مدرسة تانية. غيّرها عند الكاشير بالكارنيه الجديد.",
};

/** Seats of the stadium, front row first. Lit seats are active members. */
function seatLayout() {
  const rows = [12, 16, 20, 24, 28];
  const out: { x: number; y: number; r: number }[] = [];
  rows.forEach((count, row) => {
    const radius = 60 + row * 22;
    for (let i = 0; i < count; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / count;
      out.push({ x: 170 + radius * Math.cos(a), y: 175 + radius * Math.sin(a), r: 6 });
    }
  });
  return out;
}

export function Stadium({ active, nextAt }: { active: number; nextAt: number | null }) {
  const seats = useMemo(() => seatLayout(), []);
  const lit = Math.min(active, seats.length);
  const goal = nextAt ? Math.min(nextAt, seats.length) : null;
  return <svg viewBox="0 0 340 190" role="img" aria-label={`${ar(active)} طالب نشط في المدرّج`} className="mx-auto w-full max-w-[22rem]" data-testid="club-school-stadium">
    <path d="M30 178 A140 140 0 0 1 310 178" fill="none" stroke="#5b4148" strokeWidth="2" />
    <rect x="128" y="160" width="84" height="22" rx="6" fill="#2a1c23" stroke="#e9c69b" strokeOpacity=".35" />
    <text x="170" y="175" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff6ea">CUT CLUB</text>
    {seats.map((s, i) => {
      const on = i < lit;
      const target = goal !== null && i >= lit && i < goal;
      return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={on ? "#f5c451" : target ? "#4a3640" : "#2f2229"}
        stroke={target ? "#f5c451" : "none"} strokeOpacity={target ? 0.55 : 0} strokeDasharray={target ? "2 2" : undefined} />;
    })}
  </svg>;
}

/**
 * The member's school or university: the stadium fills with active classmates, and the school's
 * discount grows with them. Join by picking a school or naming a new one; the cashier checks the
 * card at the visit. Hidden while schools are switched off.
 */
export default function SchoolStadium() {
  // The preview page plays with demo data and makes no calls.
  const { demo } = useClubFun();
  const [data, setData] = useState<ClubSchool | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<Kind>("SCHOOL");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ClubSchoolSearch>([]);
  const [shared, setShared] = useState(false);

  const load = (init?: RequestInit) => fetch("/api/club/school", { credentials: "same-origin", cache: "no-store", ...init })
    .then(async (r) => {
      if (r.status === 401 || r.status === 404 || r.status === 503) { setStatus("hidden"); return; }
      const body = await r.json().catch(() => null) as (ClubSchool & { code?: string }) | { ok: false; code?: string } | null;
      if (!r.ok || !body || body.ok !== true) {
        // A first load that fails hides the card: the rest of CUT CLUB stays as it is.
        setStatus((cur) => { if (cur !== "loading") setError(MESSAGES[(body as { code?: string } | null)?.code ?? ""] ?? "مقدرناش نكمل دلوقتي. جرّب تاني."); return cur === "loading" ? "hidden" : cur; });
        return;
      }
      setData(body); setStatus("ready"); setError("");
    })
    .catch(() => setStatus((cur) => (cur === "loading" ? "hidden" : cur)));

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (demo) setStatus("hidden"); else void load(); }, [demo]);

  useEffect(() => {
    if (!data || data.status !== "NONE" || q.trim().length < 2) { setFound([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/club/schools?kind=${kind}&q=${encodeURIComponent(q.trim())}`, { credentials: "same-origin", cache: "no-store", signal: c.signal })
        .then((r) => r.json()).then((b) => { if (b?.ok) setFound(b.schools); }).catch(() => undefined);
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [q, kind, data]);

  if (status === "hidden") return null;
  const box = "mt-6 rounded-[24px] border border-[#e9c69b]/20 bg-[#1d1319] p-5 text-[#fff6ea]";
  if (status === "loading") return <div role="status" className={box + " text-sm text-[#e6d2c2]"}>جاري تحميل مدرستك…</div>;
  if (status === "error" || !data) return <div role="alert" className="mt-6 rounded-2xl border border-rose-400/40 bg-rose-950/30 p-5 text-sm text-[#ffd9d4]">تعذر تحميل مدرستك دلوقتي. جرّب تاني بعد شوية.</div>;

  const join = async (body: unknown) => {
    setBusy(true); setError("");
    await load({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false); setQ(""); setFound([]);
  };
  const leave = async () => { setBusy(true); await load({ method: "DELETE" }); setBusy(false); };
  const share = async () => {
    if (!data.school) return;
    const text = `انا في ${data.school.name} على CUT CLUB. كل ما نبقى أكتر الخصم بيكبر لينا كلنا. سجّل في CUT CLUB واختار نفس ال${kindName(data.school.kind)}: https://cutsaloon.com/club`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared(true); }
    } catch { /* closed */ }
  };

  if (data.status === "NONE" || !data.school) {
    return <section dir="rtl" lang="ar" className={box} data-testid="club-school-join" aria-label="مدرستك أو جامعتك">
      <h3 className="inline-flex items-center gap-2 text-lg font-black"><GraduationCap size={20} />طالب؟ ضيف مدرستك أو جامعتك</h3>
      <p className="mt-2 text-[15px] leading-7 text-[#e6d2c2]">كل ما زمايلك يزيدوا، خصم مدرستك كلها يكبر: المدارس لحد 40% والجامعات لحد 15%. وكوينزك وجواهرك شغالين عادي.</p>
      <div className="mt-4 flex gap-2" role="radiogroup" aria-label="النوع">
        {(["SCHOOL", "UNIVERSITY"] as Kind[]).map((k) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
          className={"h-11 flex-1 rounded-xl border text-[15px] font-black " + (kind === k ? "border-[#f5c451] bg-[#f5c451] text-[#2a1420]" : "border-white/15 text-[#fff6ea]")}>{kindName(k)}</button>)}
      </div>
      <label className="mt-3 flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-black/20 px-3">
        <Search size={18} className="text-[#e6d2c2]" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder={kind === "SCHOOL" ? "اسم المدرسة" : "اسم الجامعة أو الكلية"}
          className="h-full flex-1 bg-transparent text-[16px] text-[#fff6ea] placeholder:text-[#bfa99a] outline-none" data-testid="club-school-search" />
      </label>
      {found.length > 0 && <ul className="mt-3 space-y-2">{found.map((f) => <li key={f.id}>
        <button type="button" disabled={busy} onClick={() => void join({ schoolId: f.id })} data-testid="club-school-pick"
          className="flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3 text-right text-[15px]">
          <span className="font-bold text-[#fff6ea]">{f.name}</span>
          <span className="text-[13px] text-[#e6d2c2]">{ar(f.activeMembers)} طالب{f.open ? ` · ${ar(f.percent)}%` : ""}</span>
        </button></li>)}</ul>}
      {q.trim().length >= 3 && !found.some((f) => f.name.trim() === q.trim()) && <button type="button" disabled={busy}
        onClick={() => void join({ name: q.trim(), kind })} data-testid="club-school-add"
        className="mt-3 h-12 w-full rounded-xl border border-dashed border-[#f5c451]/60 text-[15px] font-black text-[#f5c451]">
        مش لاقيها؟ ضيف «{q.trim()}»</button>}
      {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
    </section>;
  }

  const s = data.school;
  const l = s.level;
  const nextAt = l.next?.members ?? null;
  return <section dir="rtl" lang="ar" className={box} data-testid="club-school" aria-label={`${kindName(s.kind)} ${s.name}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="inline-flex items-center gap-2 text-lg font-black"><GraduationCap size={20} />{s.name}</h3>
      <span data-testid="club-school-percent" className="rounded-full bg-[#f5c451] px-3 py-1 text-[15px] font-black text-[#2a1420]">
        {l.open ? `خصم ${ar(l.percent)}%` : "الخصم لسه ما فتحش"}</span>
    </div>
    <Stadium active={l.activeMembers} nextAt={nextAt} />
    <p className="text-center text-[15px] text-[#e6d2c2]"><span className="text-3xl font-black text-[#fff6ea]">{ar(l.activeMembers)}</span> طالب نشط في المدرّج</p>
    {l.next && <div className="mt-3">
      <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={l.next.members} aria-valuenow={l.activeMembers}>
        <div className="h-full rounded-full bg-[#f5c451]" style={{ width: Math.min(100, Math.round((l.activeMembers / Math.max(1, l.next.members)) * 100)) + "%" }} />
      </div>
      <p data-testid="club-school-next" className="mt-2 text-[15px] text-[#ffe7c4]">
        {l.open ? `فاضل ${ar(l.next.membersNeeded)} طالب و${kindWord(s.kind)} توصل ${ar(l.next.percent)}%، وكل واحد نشط ياخد جوهرة.`
          : `فاضل ${ar(l.next.membersNeeded)} طالب ويفتح خصم ${ar(l.next.percent)}% ل${kindWord(s.kind)}.`}</p>
    </div>}

    {data.status === "PENDING" && <p data-testid="club-school-pending" className="mt-4 rounded-xl border border-[#f5c451]/40 bg-[#f5c451]/10 p-3 text-[15px] leading-7 text-[#ffe7c4]">
      خطوة أخيرة: في زيارتك الجاية ورّي الكاشير الكارنيه بتاعك، وساعتها تتحسب في المدرّج وتاخد الخصم.</p>}
    {data.status === "EXPIRED" && <p className="mt-4 rounded-xl border border-[#f5c451]/40 bg-[#f5c451]/10 p-3 text-[15px] leading-7 text-[#ffe7c4]">
      سنة دراسية جديدة: ورّي الكاشير كارنيه السنة دي عشان ترجع تتحسب.</p>}
    {data.status === "VERIFIED" && data.services.length > 0 && <p className="mt-4 text-[14px] leading-6 text-[#e6d2c2]">
      الخصم على {data.services.map((x) => x.name).filter(Boolean).join(" أو ")}، مرة في اليوم{data.capEgp ? `، لحد ${ar(data.capEgp)} جنيه في الزيارة` : ""}. وبتكسب كوينز على اللي بتدفعه زي أي زيارة.</p>}

    {data.seats.length > 0 && <p className="mt-3 text-[14px] leading-6 text-[#e6d2c2]"><Users size={14} className="inline align-[-2px]" /> في المدرّج: {data.seats.slice(0, 12).join("، ")}{data.seats.length > 12 ? ` و${ar(data.seats.length - 12)} كمان` : ""}</p>}

    <button type="button" onClick={() => void share()} data-testid="club-school-share"
      className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f5c451] text-[16px] font-black text-[#2a1420]">
      <Share2 size={18} />{shared ? "اتنسخ، ابعته لزمايلك" : "ادعي زمايلك"}</button>

    {data.board.length > 1 && <div className="mt-5">
      <p className="inline-flex items-center gap-2 text-[15px] font-black"><Trophy size={16} />ترتيب {s.kind === "UNIVERSITY" ? "الجامعات" : "المدارس"}</p>
      <ol className="mt-2 space-y-1.5" data-testid="club-school-board">{data.board.map((b, i) => <li key={b.id}
        className={"flex items-center justify-between rounded-xl px-3 py-2 text-[14px] " + (b.mine ? "bg-[#f5c451]/15 font-black text-[#fff6ea]" : "bg-black/20 text-[#e6d2c2]")}>
        <span>{ar(i + 1)}. {b.name}</span><span>{ar(b.activeMembers)} · {ar(b.percent)}%</span></li>)}</ol>
    </div>}

    {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void leave()} className="mt-4 h-11 w-full text-[14px] text-[#d8c0ad] underline underline-offset-4">
      اخترت غلط؟ غيّر المدرسة</button>}
    {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
  </section>;
}
