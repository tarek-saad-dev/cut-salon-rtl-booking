"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Crown, Gem, GraduationCap, Hourglass, KeyRound, Plus, Share2, Sparkles, UserMinus, Users } from "lucide-react";
import type { ClubCrewPreview, ClubSchool } from "@/lib/club/clubSchool";

const ar = (n: number) => n.toLocaleString("ar-EG");
type Crew = NonNullable<ClubSchool["crew"]>;
type Seat = { name: string; checked: boolean; founder: boolean; me: boolean };
export const CREW_INVITE_KEY = "cutclub-crew-invite";
const SEEN_PREFIX = "cutclub-crew-seen-";

/** Invite link for a crew code. */
export const crewLink = (code: string) => `https://cutsaloon.com/club?crew=${code}`;

/** The code a member opened from a friend's link (kept 7 days, so it survives signing in). */
export function readInvite(): string | null {
  try {
    const raw = window.localStorage.getItem(CREW_INVITE_KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    if (!code || !/^[A-Z2-9]{6}$/.test(code) || !at || Date.now() - at > 7 * 864e5) return null;
    return code;
  } catch { return null; }
}
export function clearInvite() { try { window.localStorage.removeItem(CREW_INVITE_KEY); } catch { /* private mode */ } }

/** The number counts up from where it was, so a new member feels like a jump. */
function useCountUp(target: number, from: number) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || from === target) { setV(target); return; }
    let raf = 0; const start = performance.now(); const dur = 900;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / dur); const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(from + (target - from) * e));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, from]);
  return v;
}

const initial = (name: string) => [...name.trim()][0] ?? "؟";

/**
 * The crew circle: every seat around the gold coin is a friend. Gold seats count (card checked),
 * dashed amber seats wait for the card, empty seats each promise +1%. New seats since the last
 * visit pop and ring once.
 */
export function CrewCircle({ seats, maxMembers, percent, maxPercent, percentPerMember, fresh = 0, size = "lg", label }: {
  seats: readonly Seat[]; maxMembers: number; percent: number; maxPercent: number; percentPerMember: number;
  /** How many of the last seats are new since the member last looked. */
  fresh?: number; size?: "lg" | "sm"; label?: string;
}) {
  const n = Math.max(2, maxMembers);
  const pos = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: 160 + 124 * Math.cos(a), y: 160 + 124 * Math.sin(a) };
  }), [n]);
  const shown = useCountUp(percent, Math.max(0, percent - fresh * percentPerMember));
  const arc = 2 * Math.PI * 84;
  const filled = maxPercent > 0 ? Math.min(1, percent / maxPercent) : 0;
  const firstFresh = seats.length - fresh;
  return <svg viewBox="0 0 320 320" role="img" data-testid="club-crew-circle"
    aria-label={label ?? `${ar(seats.length)} من ${ar(n)} في الجروب، وخصم الجروب ${ar(percent)}%`}
    className={"mx-auto block " + (size === "lg" ? "w-full max-w-[19rem]" : "w-40")}>
    <defs>
      <radialGradient id="crew-coin" cx="40%" cy="35%" r="75%"><stop offset="0%" stopColor="#ffe9a8" /><stop offset="55%" stopColor="#f5c451" /><stop offset="100%" stopColor="#b8860b" /></radialGradient>
      <filter id="crew-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" /></filter>
    </defs>
    <circle cx="160" cy="160" r="146" fill="none" stroke="#f5c451" strokeOpacity=".18" strokeWidth="1.2" strokeDasharray="3 7"
      className="origin-center [transform-box:view-box] motion-safe:animate-[spin_40s_linear_infinite]" />
    <circle cx="160" cy="160" r="84" fill="none" stroke="#ffffff" strokeOpacity=".08" strokeWidth="9" />
    <circle cx="160" cy="160" r="84" fill="none" stroke="#f5c451" strokeWidth="9" strokeLinecap="round"
      strokeDasharray={`${(arc * filled).toFixed(1)} ${arc.toFixed(1)}`} transform="rotate(-90 160 160)"
      className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-1000" />
    <g className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-bump_900ms_ease-out_1]">
      <circle cx="160" cy="160" r="64" fill="url(#crew-coin)" />
      <circle cx="160" cy="160" r="56" fill="none" stroke="#7a4e0e" strokeOpacity=".35" strokeWidth="1.5" />
      <text x="160" y="164" textAnchor="middle" fontSize="38" fontWeight="900" fill="#2a1420" data-testid="club-crew-coin">{ar(shown)}%</text>
      <text x="160" y="188" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#4a2a10">خصم الجروب</text>
    </g>
    {pos.map((p, i) => {
      const s = seats[i];
      const isNew = s && i >= firstFresh;
      const delay = { animationDelay: `${Math.min(i, 24) * 45}ms` };
      if (!s) return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
        <circle r="16" fill="#1d1218" stroke="#e6d2c2" strokeOpacity=".35" strokeDasharray="3 3" />
        <text y="4.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#d8c0ad">+{ar(percentPerMember)}%</text>
      </g>;
      const fill = s.me ? "#7fe0e8" : s.checked ? "#f5c451" : "#2b1d16";
      return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
        <g className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-pop_520ms_cubic-bezier(.3,1.6,.5,1)_both]" style={delay}>
          {(s.checked || s.me) && <circle r="19" fill={fill} opacity=".45" filter="url(#crew-glow)" />}
          {isNew && <circle r="18" fill="none" stroke="#ffe08a" strokeWidth="2" className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-ring_1.4s_ease-out_3]" />}
          <circle r="17" fill={fill} stroke={s.checked || s.me ? "#7a4e0e" : "#f5c451"} strokeWidth={s.checked || s.me ? 1.2 : 1.6}
            strokeDasharray={s.checked || s.me ? undefined : "4 2.5"} />
          <text y="5.5" textAnchor="middle" fontSize="15" fontWeight="900" fill={s.checked || s.me ? "#2a1420" : "#ffe7c4"}>{initial(s.name)}</text>
          {s.founder && <path d="M-8 -26 L-5 -19 L0 -25 L5 -19 L8 -26 L7 -16 L-7 -16 Z" fill="#ffe08a" stroke="#7a4e0e" strokeWidth=".8" />}
          {!s.checked && <circle cx="12" cy="12" r="5.5" fill="#e98e7a" stroke="#1a1117" strokeWidth="1.5" />}
        </g>
      </g>;
    })}
  </svg>;
}

const MESSAGE: Record<string, string> = {
  CREW_NAME_INVALID: "اكتب اسم الجروب (من حرفين لـ40) واسم الجامعة.",
  TOO_MANY_CREWS: "أسست جروبين الشهر ده. ادخل جروب صاحبك بالكود.",
  CREW_CODE_INVALID: "الكود 6 حروف وأرقام، زي ما هو في اللينك.",
  CREW_NOT_FOUND: "مفيش جروب بالكود ده. اتأكد منه مع صاحبك.",
  CREW_FULL: "الجروب ده كامل 20. أسس جروب جديد لصحابك.",
  CHANGE_AT_CASHIER: "كارنيهك متأكد على جروب أو مدرسة تانية. غيّرها عند الكاشير.",
  SESSION_REQUIRED: "سجّل دخول الأول.",
};
export const crewMessage = (code?: string) => MESSAGE[code ?? ""] ?? "مقدرناش نكمل دلوقتي. جرّب تاني.";

/** Not in a crew yet: found one, or join a friend's with the code. */
export function CrewJoin({ busy, onCreate, onJoin, error }: {
  busy: boolean; error: string;
  onCreate: (crewName: string, university: string) => void; onJoin: (code: string) => void;
}) {
  const [mode, setMode] = useState<"create" | "code">("create");
  const [crewName, setCrewName] = useState("");
  const [uni, setUni] = useState("");
  const [code, setCode] = useState("");
  const demoSeats: Seat[] = [{ name: "إنت", checked: true, founder: true, me: true }, { name: "عمر", checked: true, founder: false, me: false }, { name: "يوسف", checked: false, founder: false, me: false }];
  const input = "h-12 w-full rounded-2xl border border-white/15 bg-black/30 px-3 text-[16px] text-[#fff6ea] placeholder:text-[#bfa99a] outline-none focus:border-[#f5c451]";
  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return <div className="mt-4" data-testid="club-crew-join">
    <div className="flex items-center gap-3 rounded-2xl bg-black/25 p-3">
      <CrewCircle seats={demoSeats} maxMembers={20} percent={2} maxPercent={20} percentPerMember={1} size="sm" label="مثال: جروب فيه 3، والخصم بيكبر مع كل واحد" />
      <p className="min-w-0 flex-1 text-[14px] leading-6 text-[#e6d2c2]">إنت وصحابك في <b className="text-[#fff6ea]">جروب لحد 20</b>.
        كل صاحب الكاشير يشوف كارنيهه بيزوّد <b className="text-[#ffe7c4]">1%</b> للجروب كله. الجروب الكامل = <b className="text-[#ffe7c4]">20%</b>.</p>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label="الجروب">
      {([["create", "أسس جروب", Plus], ["code", "معايا كود", KeyRound]] as const).map(([m, t, Icon]) =>
        <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
          className={"inline-flex h-12 items-center justify-center gap-2 rounded-2xl border-2 text-[15px] font-black " + (mode === m ? "border-[#f5c451] bg-[#f5c451]/12 text-[#fff6ea]" : "border-white/12 bg-black/20 text-[#e6d2c2]")}>
          <Icon size={17} aria-hidden="true" />{t}</button>)}
    </div>
    {mode === "create" ? <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); onCreate(crewName.trim(), uni.trim()); }}>
      <input className={input} value={crewName} onChange={(e) => setCrewName(e.target.value)} maxLength={40} placeholder="اسم الجروب، مثلًا: شلة هندسة" data-testid="club-crew-name" aria-label="اسم الجروب" />
      <input className={input} value={uni} onChange={(e) => setUni(e.target.value)} maxLength={70} placeholder="جامعتك أو كليتك" data-testid="club-crew-university" aria-label="الجامعة" />
      <button type="submit" disabled={busy || crewName.trim().length < 2 || uni.trim().length < 3} data-testid="club-crew-create"
        className="h-14 w-full rounded-2xl bg-[#f5c451] text-[17px] font-black text-[#2a1420] shadow-[0_5px_0_#b8860b] disabled:opacity-50 active:translate-y-[4px] active:shadow-[0_1px_0_#b8860b]">
        أسس الجروب وخد لينك الدعوة</button>
    </form> : <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); onJoin(cleanCode); }}>
      <input className={input + " flex-1 text-center font-black tracking-[.35em] [direction:ltr]"} value={cleanCode} onChange={(e) => setCode(e.target.value)}
        inputMode="text" autoCapitalize="characters" placeholder="ABC234" aria-label="كود الجروب" data-testid="club-crew-code" />
      <button type="submit" disabled={busy || cleanCode.length !== 6} data-testid="club-crew-enter"
        className="h-12 shrink-0 rounded-2xl bg-[#f5c451] px-5 text-[16px] font-black text-[#2a1420] disabled:opacity-50">ادخل</button>
    </form>}
    {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
  </div>;
}

/** A friend's invite: who asked, how full the crew is, one button to join. */
export function CrewInvite({ code, preview, busy, onJoin, onDismiss, moving }: {
  code: string; preview: ClubCrewPreview | null; busy: boolean; onJoin: () => void; onDismiss: () => void; moving: boolean;
}) {
  if (!preview) return null;
  const ghost: Seat[] = Array.from({ length: preview.seatsTaken }, (_, i) => ({ name: i === 0 ? preview.founder || "؟" : "•", checked: true, founder: i === 0, me: false }));
  return <div className="mt-4 rounded-3xl border-2 border-[#f5c451]/70 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(245,196,81,.18),transparent_60%)] p-4" data-testid="club-crew-invite">
    <p className="flex items-center gap-2 text-[13px] font-bold text-[#ffe7c4]"><Sparkles size={15} aria-hidden="true" />دعوة لجروب</p>
    <h3 className="mt-1 text-[19px] font-black leading-7">{preview.founder ? `${preview.founder} عازمك على «${preview.crewName}»` : `دعوة لـ«${preview.crewName}»`}</h3>
    {preview.university && <p className="text-[14px] text-[#e6d2c2]">{preview.university}</p>}
    <CrewCircle seats={ghost} maxMembers={preview.maxMembers} percent={preview.percent} maxPercent={preview.maxPercent} percentPerMember={1} size="sm" />
    <p className="text-center text-[14px] text-[#e6d2c2]"><b className="text-[#fff6ea]">{ar(preview.seatsTaken)} من {ar(preview.maxMembers)}</b> في الجروب · كل واحد بيزوّد 1%</p>
    {preview.full ? <p className="mt-3 rounded-2xl bg-black/25 p-3 text-center text-[14px] text-[#ffd9d4]">الجروب ده كامل. أسس جروب لصحابك من تحت.</p>
      : <button type="button" disabled={busy} onClick={onJoin} data-testid="club-crew-accept"
        className="mt-3 h-14 w-full rounded-2xl bg-[#f5c451] text-[17px] font-black text-[#2a1420] shadow-[0_5px_0_#b8860b] disabled:opacity-50 active:translate-y-[4px] active:shadow-[0_1px_0_#b8860b]">
        {moving ? "انقل للجروب ده" : "ادخل الجروب"}</button>}
    <button type="button" onClick={onDismiss} className="mt-1 h-10 w-full text-[13.5px] text-[#d8c0ad] underline underline-offset-4">مش دلوقتي</button>
    <span className="sr-only">الكود {code}</span>
  </div>;
}

/** The member's crew: circle, next seat, milestones, invite, the list of friends. */
export function CrewBoard({ crew, percent, open, verified, onRemove, busy, demo }: {
  crew: Crew; percent: number; open: boolean; verified: boolean; busy: boolean; demo: boolean;
  onRemove: (memberId: number) => void;
}) {
  const [copied, setCopied] = useState<"" | "code" | "link">("");
  const seen = useRef<number | null>(null);
  const [fresh, setFresh] = useState(0);
  const total = crew.members.length;
  const checked = crew.members.filter((m) => m.checked).length;
  useEffect(() => {
    if (seen.current !== null) return;
    try {
      const k = SEEN_PREFIX + crew.code;
      const before = Number(window.localStorage.getItem(k) ?? NaN);
      seen.current = total;
      if (Number.isFinite(before) && total > before) setFresh(total - before);
      window.localStorage.setItem(k, String(total));
    } catch { seen.current = total; }
  }, [crew.code, total]);

  const left = Math.max(0, crew.maxMembers - total);
  const share = async () => {
    const text = `انضم لجروبي «${crew.crewName}» على CUT CLUB. كل واحد فينا بيزوّد خصم الجروب 1% لحد ${ar(crew.maxMembers * crew.percentPerMember)}%: ${crewLink(crew.code)}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied("link"); }
    } catch { /* closed */ }
  };
  const copyCode = async () => { try { await navigator.clipboard.writeText(crew.code); setCopied("code"); } catch { /* blocked */ } };

  return <div data-testid="club-crew">
    <CrewCircle seats={crew.members} maxMembers={crew.maxMembers} percent={open ? percent : 0} maxPercent={crew.maxMembers * crew.percentPerMember}
      percentPerMember={crew.percentPerMember} fresh={fresh} />
    <p className="-mt-1 text-center text-[14px] text-[#e6d2c2]">
      <span className="text-[30px] font-black leading-9 text-[#fff6ea]">{ar(total)}</span> من {ar(crew.maxMembers)} في الجروب
      {checked < total && <span className="block text-[12.5px] text-[#e6d2c2]">{ar(checked)} متأكدين بالكارنيه · الباقي مستني الكاشير</span>}</p>
    {fresh > 0 && <p className="mt-2 rounded-full bg-[#f5c451]/15 px-3 py-1.5 text-center text-[13.5px] font-bold text-[#ffe7c4] motion-safe:animate-[crew-pop_520ms_ease-out_both]" data-testid="club-crew-fresh">
      {fresh === 1 ? "صاحب جديد دخل من آخر مرة!" : `${ar(fresh)} صحاب جداد دخلوا من آخر مرة!`}</p>}

    <div className="mt-3 rounded-2xl border border-white/10 bg-black/25 p-3" data-testid="club-crew-next">
      <div className="flex items-center justify-between text-[13px] font-bold">
        <span className="text-[#fff6ea]">{open ? `${ar(percent)}% دلوقتي` : "الخصم يبدأ من صاحبين"}</span>
        <span className="text-[#ffe7c4]">{left > 0 ? `فاضل ${ar(left)} مكان` : "الجروب كامل!"}</span>
      </div>
      <div className="relative mt-3 h-3 rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={crew.maxMembers} aria-valuenow={checked} aria-label="الأعضاء المتأكدين">
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#f5c451,#ffe08a)] motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${(Math.min(checked, crew.maxMembers) / crew.maxMembers) * 100}%` }} />
        {crew.milestones.map((m) => {
          const reached = checked >= m;
          return <span key={m} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${(m / crew.maxMembers) * 100}%` }}>
            <span className={"grid h-6 w-6 place-items-center rounded-full border-2 " + (reached ? "border-[#7fe0e8] bg-[#123a3e] text-[#7fe0e8]" : "border-white/25 bg-[#1a1117] text-[#d8c0ad]")}><Gem size={12} aria-hidden="true" /></span>
          </span>;
        })}
      </div>
      <div className="relative mt-1 h-4 text-[11px] font-bold text-[#d8c0ad]">
        {crew.milestones.map((m) => <span key={m} className="absolute -translate-x-1/2" style={{ left: `${(m / crew.maxMembers) * 100}%` }}>{ar(m)}</span>)}
      </div>
      <p className="mt-1 text-[13.5px] leading-6 text-[#ffe7c4]">{left > 0
        ? `كل صاحب جديد يزوّد ${ar(crew.percentPerMember)}% لكلكم، وعند كل جوهرة على الخط كل واحد متأكد ياخد جوهرة.`
        : `الجروب كامل: ${ar(crew.maxMembers * crew.percentPerMember)}% لكل واحد فيكم.`}</p>
    </div>

    {left > 0 && <div className="mt-3 rounded-2xl bg-black/25 p-3" data-testid="club-crew-share-box">
      <button type="button" onClick={() => void share()} data-testid="club-crew-share"
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#f5c451] text-[17px] font-black text-[#2a1420] shadow-[0_5px_0_#b8860b] active:translate-y-[4px] active:shadow-[0_1px_0_#b8860b]">
        <Share2 size={19} aria-hidden="true" />{copied === "link" ? "اتنسخ، ابعته لصحابك" : "ابعت لينك الجروب لصحابك"}</button>
      <button type="button" onClick={() => void copyCode()} data-testid="club-crew-code-chip"
        className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#f5c451]/50 text-[14px] text-[#e6d2c2]">
        <span>الكود</span><b className="font-black tracking-[.3em] text-[#fff6ea] [direction:ltr]">{crew.code}</b>
        <Copy size={15} aria-hidden="true" /><span className="text-[12.5px]">{copied === "code" ? "اتنسخ" : "انسخ"}</span></button>
    </div>}

    <ul className="mt-4 space-y-1.5" data-testid="club-crew-members" aria-label="أعضاء الجروب">
      {crew.members.map((m, i) => <li key={i} className={"flex items-center gap-3 rounded-2xl px-3 py-2 " + (m.me ? "border border-[#7fe0e8]/50 bg-[#7fe0e8]/10" : "bg-black/25")}>
        <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-full text-[15px] font-black " + (m.me ? "bg-[#7fe0e8] text-[#0d2a2d]" : m.checked ? "bg-[#f5c451] text-[#2a1420]" : "border-2 border-dashed border-[#f5c451]/70 text-[#ffe7c4]")}>{initial(m.name)}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 truncate text-[15px] font-bold text-[#fff6ea]">{m.name}{m.me ? " (إنت)" : ""}
            {m.founder && <Crown size={14} className="shrink-0 text-[#ffe08a]" aria-label="مؤسس الجروب" />}</span>
          <span className={"flex items-center gap-1 text-[12.5px] " + (m.checked ? "text-[#9be8a8]" : "text-[#ffc9b8]")}>
            {m.checked ? "متأكد بالكارنيه · بيزوّد 1%" : <><Hourglass size={12} aria-hidden="true" />مستني الكارنيه عند الكاشير</>}</span>
        </span>
        {m.memberId !== null && <button type="button" disabled={busy || demo} onClick={() => onRemove(m.memberId!)} aria-label={`شيل ${m.name} من الجروب`}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-white/15 px-2.5 text-[12.5px] text-[#e6d2c2]"><UserMinus size={14} aria-hidden="true" />شيل</button>}
      </li>)}
    </ul>
    {!verified && <p className="mt-3 flex items-start gap-2 rounded-2xl border border-[#f5c451]/40 bg-[#f5c451]/10 p-3 text-[14px] leading-6 text-[#ffe7c4]">
      <GraduationCap size={18} className="mt-0.5 shrink-0" aria-hidden="true" />في زيارتك الجاية ورّي الكاشير كارنيه الجامعة، وساعتها كرسيك ينوّر ويزوّد خصم الجروب.</p>}
    <p className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] text-[#d8c0ad]"><Users size={13} aria-hidden="true" />{crew.isFounder ? "إنت مؤسس الجروب" : "الكاشير بيشوف كارنيه كل واحد مرة في السنة"}</p>
  </div>;
}
