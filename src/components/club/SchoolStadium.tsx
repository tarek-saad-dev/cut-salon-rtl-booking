"use client";
import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Check, Coins, GraduationCap, School, Scissors, Search, Share2, Trophy, Users, Wallet } from "lucide-react";
import type { ClubCrewPreview, ClubSchool, ClubSchoolSearch } from "@/lib/club/clubSchool";
import { useClubFun } from "./fun/ClubFunContext";
import { StoryOverlay } from "./CutClubStory";
import { CrewBoard, CrewInvite, CrewJoin, clearInvite, crewMessage, readInvite } from "./UniversityCrew";

type Kind = "SCHOOL" | "UNIVERSITY";
type Status = "loading" | "hidden" | "ready";
const ar = (n: number) => n.toLocaleString("ar-EG");
const kindWord = (k: Kind) => (k === "UNIVERSITY" ? "جامعتك" : "مدرستك");
const kindName = (k: Kind) => (k === "UNIVERSITY" ? "جامعة" : "مدرسة");
const MAX: Record<Kind, number> = { SCHOOL: 40, UNIVERSITY: 20 };
const STORY = "/cut-club-school-story.html?embed=1";
const SEEN = "cutclub-school-story-seen-v1";
const CREW_STORY = "/cut-club-crew-story.html?embed=1";
const CREW_SEEN = "cutclub-crew-story-seen-v1";

const MESSAGES: Record<string, string> = {
  SCHOOL_DISABLED: "المدرسة دي مش متاحة في CUT CLUB.",
  SCHOOL_NAME_INVALID: "اكتب اسم المدرسة أو الجامعة كامل.",
  TOO_MANY_NEW_SCHOOLS: "ضفت مدارس جديدة كتير الشهر ده. اختار من القايمة.",
  CHANGE_AT_CASHIER: "كارنيهك متأكد على مدرسة تانية. غيّرها عند الكاشير بالكارنيه الجديد.",
  USE_CREW: "الجامعات بقت جروبات: أسس جروب أو ادخل بكود صاحبك.",
};
const say = (code?: string) => MESSAGES[code ?? ""] ?? crewMessage(code);

/** The preview page plays with this sample and makes no calls. */
const SAMPLE: ClubSchool = {
  ok: true, status: "VERIFIED", expiresOn: "2027-08-31", capEgp: 75,
  school: { id: 1, kind: "SCHOOL", name: "مدرسة النصر الثانوية", status: "ACTIVE",
    level: { level: 2, percent: 10, activeMembers: 12, open: true, maxPercent: 40, next: { level: 3, members: 20, percent: 15, membersNeeded: 8 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد"],
  board: [{ id: 1, name: "مدرسة النصر الثانوية", activeMembers: 12, percent: 10, mine: true }, { id: 2, name: "الرمل الثانوية", activeMembers: 9, percent: 5, mine: false }, { id: 3, name: "سان مارك", activeMembers: 6, percent: 5, mine: false }],
  services: [{ proId: 9, name: "حلاقة شعر" }, { proId: 20, name: "شعر ودقن" }],
};

/** The preview's university crew: 9 seats, 7 checked, 2 waiting for the card. */
const SAMPLE_CREW: ClubSchool = {
  ...SAMPLE, capEgp: 50,
  school: { id: 7, kind: "UNIVERSITY", name: "شلة هندسة · جامعة طنطا", status: "ACTIVE",
    level: { level: 1, percent: 7, activeMembers: 7, open: true, maxPercent: 20, next: { level: 1, members: 8, percent: 8, membersNeeded: 1 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"],
  board: [{ id: 7, name: "شلة هندسة · جامعة طنطا", activeMembers: 7, percent: 7, mine: true }, { id: 8, name: "تجارة 2027 · جامعة طنطا", activeMembers: 5, percent: 5, mine: false }, { id: 9, name: "الصيادلة · جامعة الدلتا", activeMembers: 3, percent: 3, mine: false }],
  crew: { code: "TK7H2Q", crewName: "شلة هندسة", university: "جامعة طنطا", isFounder: true, maxMembers: 20, percentPerMember: 1, minMembersToOpen: 2, milestones: [5, 10, 15, 20],
    members: [
      { memberId: null, name: "عمر", checked: true, founder: true, me: true },
      ...["أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"].map((name) => ({ memberId: null, name, checked: true, founder: false, me: false })),
      { memberId: 31, name: "حسن", checked: false, founder: false, me: false }, { memberId: 32, name: "مروان", checked: false, founder: false, me: false },
    ] },
};
const SAMPLE_INVITE: ClubCrewPreview = { crewName: "شلة هندسة", university: "جامعة طنطا", founder: "عمر", seatsTaken: 9, maxMembers: 20, percent: 7, maxPercent: 20, full: false };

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

function StoryButton({ onOpen, seen, crew = false }: { onOpen: () => void; seen: boolean; crew?: boolean }) {
  const ring = seen ? "bg-[#5a4540]" : "bg-[conic-gradient(from_200deg,#f5c451,#e98e7a,#b36ad0,#4fbfc9,#f5c451)]";
  return <button type="button" onClick={onOpen} data-testid="club-school-story"
    className="group flex w-full items-center gap-3 rounded-2xl bg-black/25 p-2.5 text-start [touch-action:manipulation] hover:bg-black/35">
    <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full p-[3px]">
      <span aria-hidden="true" className={"absolute inset-0 rounded-full " + ring + (seen ? "" : " motion-safe:animate-[spin_6s_linear_infinite]")} />
      <span className="relative grid h-full w-full place-items-center rounded-full border-[3px] border-[#140c11] bg-[#2a1a10] text-[#f5c451] motion-safe:group-hover:scale-105">
        {crew ? <Users size={22} aria-hidden="true" /> : <GraduationCap size={22} aria-hidden="true" />}
      </span>
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-black text-[#fff6ea]">{crew ? "إزاي جروب الجامعة بيشتغل؟" : "إزاي المدارس بتشتغل؟"}</span>
      <span className="mt-0.5 block text-[13px] leading-5 text-[#e6d2c2]">{crew ? "5 ستوريز: من اللينك لحد الـ20%" : "8 ستوريز قصيرة: من الكارنيه لحد الخصم"}</span>
    </span>
  </button>;
}

function Steps({ at, crew = false }: { at: 1 | 2 | 3; crew?: boolean }) {
  const items = [crew ? "دخلت الجروب" : "اخترت المدرسة", "ورّي الكارنيه للكاشير", "خصمك يشتغل"];
  return <ol className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-steps">
    {items.map((label, i) => {
      const n = i + 1, done = n < at, now = n === at;
      return <li key={label} className={"rounded-2xl border p-2.5 text-center " + (now ? "border-[#f5c451] bg-[#f5c451]/12" : done ? "border-[#58cc7a]/50 bg-[#58cc7a]/10" : "border-white/10 bg-black/20")}>
        <span className={"mx-auto grid h-7 w-7 place-items-center rounded-full text-[13px] font-black " + (done ? "bg-[#58cc7a] text-[#0b2a15]" : now ? "bg-[#f5c451] text-[#2a1420]" : "bg-white/10 text-[#e6d2c2]")}>
          {done ? <Check size={15} aria-hidden="true" /> : ar(n)}</span>
        <span className={"mt-1.5 block text-[12.5px] font-bold leading-5 " + (now || done ? "text-[#fff6ea]" : "text-[#d8c0ad]")}>{label}</span>
      </li>;
    })}
  </ol>;
}

/**
 * The member's school or university: the stadium fills with active classmates, and the school's
 * discount grows with them. Join by picking a school or naming a new one; the cashier checks the
 * card at the visit. The story ring beside it explains the whole idea. Hidden while schools are off.
 */
export default function SchoolStadium() {
  const { demo } = useClubFun();
  const [data, setData] = useState<ClubSchool | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<Kind>("SCHOOL");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ClubSchoolSearch>([]);
  const [shared, setShared] = useState(false);
  const [story, setStory] = useState(false);
  const [seen, setSeen] = useState(true);
  const [crewSeen, setCrewSeen] = useState(true);
  const [invite, setInvite] = useState<{ code: string; preview: ClubCrewPreview } | null>(null);

  useEffect(() => { try { setSeen(window.localStorage.getItem(SEEN) === "1"); setCrewSeen(window.localStorage.getItem(CREW_SEEN) === "1"); } catch { setSeen(false); setCrewSeen(false); } }, []);
  const storyIsCrew = (data?.school?.kind ?? kind) === "UNIVERSITY";
  const openStory = () => {
    setStory(true);
    if (storyIsCrew) setCrewSeen(true); else setSeen(true);
    try { window.localStorage.setItem(storyIsCrew ? CREW_SEEN : SEEN, "1"); } catch { /* private mode */ }
  };

  const load = (init?: RequestInit, url = "/api/club/school") => fetch(url, { credentials: "same-origin", cache: "no-store", ...init })
    .then(async (r) => {
      if (r.status === 401 || r.status === 404 || r.status === 503) { setStatus("hidden"); return; }
      const body = await r.json().catch(() => null) as (ClubSchool & { code?: string }) | { ok: false; code?: string } | null;
      if (!r.ok || !body || body.ok !== true) {
        // A first load that fails hides the card: the rest of CUT CLUB stays as it is.
        setStatus((cur) => { if (cur !== "loading") setError(say((body as { code?: string } | null)?.code)); return cur === "loading" ? "hidden" : cur; });
        return;
      }
      setData(body); setStatus("ready"); setError("");
    })
    .catch(() => setStatus((cur) => (cur === "loading" ? "hidden" : cur)));

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!demo) { void load(); return; }
    // The preview can show each state: ?school=join or ?school=pending.
    const v = new URLSearchParams(window.location.search).get("school");
    const none = { ...SAMPLE, status: "NONE" as const, school: null, seats: [], board: [] };
    setData(v === "join" || v === "crew-join" || v === "crew-invite" ? none : v === "pending" ? { ...SAMPLE, status: "PENDING" } : v === "crew" ? SAMPLE_CREW : SAMPLE);
    if (v === "crew-join") setKind("UNIVERSITY");
    if (v === "crew-invite") { setInvite({ code: "TK7H2Q", preview: SAMPLE_INVITE }); setKind("UNIVERSITY"); }
    setStatus("ready");
  }, [demo]);

  // A friend's invite link (kept through sign-in): show who asked and how full the crew is.
  useEffect(() => {
    if (demo || status !== "ready") return;
    const code = readInvite();
    if (!code || data?.crew?.code === code) { if (code) clearInvite(); setInvite(null); return; }
    let live = true;
    fetch(`/api/club/crew?code=${code}`, { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json()).then((b) => { if (!live) return; if (b?.ok) { setInvite({ code, preview: b.crew }); setKind("UNIVERSITY"); } else clearInvite(); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [demo, status, data?.crew?.code]);

  useEffect(() => {
    if (demo || !data || data.status !== "NONE" || q.trim().length < 2) { setFound([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/club/schools?kind=${kind}&q=${encodeURIComponent(q.trim())}`, { credentials: "same-origin", cache: "no-store", signal: c.signal })
        .then((r) => r.json()).then((b) => { if (b?.ok) setFound(b.schools); }).catch(() => undefined);
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [q, kind, data, demo]);

  if (status === "hidden") return null;
  const box = "mt-6 overflow-hidden rounded-[28px] border border-[#e9c69b]/25 bg-[linear-gradient(180deg,#2a1b24_0%,#1a1117_55%,#140d12_100%)] p-4 text-[#fff6ea] shadow-[0_18px_40px_-24px_rgba(0,0,0,.8)] sm:p-5";
  if (status === "loading" || !data) return <div role="status" className={box + " text-sm text-[#e6d2c2]"}>جاري تحميل مدرستك…</div>;
  const overlay = story && (storyIsCrew
    ? <StoryOverlay onClose={() => setStory(false)} src={CREW_STORY} title="إزاي جروب الجامعة بيشتغل في CUT CLUB" />
    : <StoryOverlay onClose={() => setStory(false)} src={STORY} title="إزاي المدارس بتشتغل في CUT CLUB" />);
  const crewCall = async (method: "POST" | "DELETE", body: unknown) => {
    if (demo) return;
    setBusy(true); setError("");
    await load({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, "/api/club/crew");
    setBusy(false);
  };
  const acceptInvite = async () => { if (!invite) return; await crewCall("POST", { action: "join", code: invite.code }); clearInvite(); };
  const dropInvite = () => { clearInvite(); setInvite(null); };
  const inviteCard = invite && <CrewInvite code={invite.code} preview={invite.preview} busy={busy} moving={!!data.school}
    onJoin={() => void acceptInvite()} onDismiss={dropInvite} />;

  const join = async (body: unknown) => {
    if (demo) return;
    setBusy(true); setError("");
    await load({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false); setQ(""); setFound([]);
  };
  const leave = async () => { if (demo) return; setBusy(true); await load({ method: "DELETE" }); setBusy(false); };
  const share = async () => {
    if (!data.school) return;
    const text = `انا في ${data.school.name} على CUT CLUB. كل ما نبقى أكتر الخصم بيكبر لينا كلنا. سجّل في CUT CLUB واختار نفس ال${kindName(data.school.kind)}: https://cutsaloon.com/club`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared(true); }
    } catch { /* closed */ }
  };

  if (data.status === "NONE" || !data.school) {
    const exact = found.some((f) => f.name.trim() === q.trim());
    return <section dir="rtl" lang="ar" className={box} data-testid="club-school-join" aria-label="مدرستك أو جامعتك">
      <StoryButton onOpen={openStory} seen={kind === "UNIVERSITY" ? crewSeen : seen} crew={kind === "UNIVERSITY"} />
      {inviteCard}
      <div className="mt-4 flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f5c451] text-[#2a1420]"><School size={24} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h3 className="text-[19px] font-black leading-7">طالب؟ ضيف مدرستك أو جامعتك</h3>
          <p className="mt-1 text-[14.5px] leading-6 text-[#e6d2c2]">كل ما زمايلك يزيدوا، خصمكم كلكم يكبر. وكوينزك وجواهرك شغالين زي ما هما.</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="النوع">
        {(["SCHOOL", "UNIVERSITY"] as Kind[]).map((k) => {
          const on = kind === k;
          const Icon = k === "SCHOOL" ? School : Users;
          return <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setKind(k)}
            className={"rounded-2xl border-2 p-3 text-start transition-colors " + (on ? "border-[#f5c451] bg-[#f5c451]/12" : "border-white/12 bg-black/20")} data-testid={"club-school-kind-" + k.toLowerCase()}>
            <span className="flex items-center gap-2 text-[15px] font-black"><Icon size={18} className={on ? "text-[#f5c451]" : "text-[#e6d2c2]"} aria-hidden="true" />{k === "UNIVERSITY" ? "جامعة" : kindName(k)}</span>
            <span className="mt-1 block text-[13px] text-[#e6d2c2]">{k === "UNIVERSITY" ? <>جروب صحاب لحد <b className="text-[#ffe7c4]">{ar(MAX[k])}%</b></> : <>خصم لحد <b className="text-[#ffe7c4]">{ar(MAX[k])}%</b></>}</span>
          </button>;
        })}
      </div>
      {kind === "UNIVERSITY" ? <CrewJoin busy={busy} error={error}
        onCreate={(crewName, university) => void crewCall("POST", { action: "create", crewName, university })}
        onJoin={(code) => void crewCall("POST", { action: "join", code })} /> : <>
      <label className="mt-3 flex h-12 items-center gap-2 rounded-2xl border border-white/15 bg-black/30 px-3 focus-within:border-[#f5c451]">
        <Search size={18} className="text-[#e6d2c2]" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder={kind === "SCHOOL" ? "اكتب اسم مدرستك" : "اكتب اسم جامعتك أو كليتك"}
          className="h-full flex-1 bg-transparent text-[16px] text-[#fff6ea] placeholder:text-[#bfa99a] outline-none" data-testid="club-school-search" />
      </label>
      {found.length > 0 && <ul className="mt-2 space-y-2">{found.map((f) => <li key={f.id}>
        <button type="button" disabled={busy} onClick={() => void join({ schoolId: f.id })} data-testid="club-school-pick"
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 text-right hover:border-[#f5c451]/60">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/8 text-[#f5c451]"><School size={17} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold text-[#fff6ea]">{f.name}</span>
            <span className="block text-[12.5px] text-[#e6d2c2]">{ar(f.activeMembers)} طالب{f.open ? ` · خصم ${ar(f.percent)}%` : " · لسه بيتملى"}</span></span>
          <span className="rounded-full bg-[#f5c451] px-3 py-1 text-[13px] font-black text-[#2a1420]">انضم</span>
        </button></li>)}</ul>}
      {q.trim().length >= 3 && !exact && <button type="button" disabled={busy}
        onClick={() => void join({ name: q.trim(), kind })} data-testid="club-school-add"
        className="mt-2 h-12 w-full rounded-2xl border-2 border-dashed border-[#f5c451]/60 text-[15px] font-black text-[#f5c451]">
        مش لاقيها؟ ضيف «{q.trim()}»</button>}
      {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
      </>}
      <Steps at={1} crew={kind === "UNIVERSITY"} />
      {overlay}
    </section>;
  }

  const s = data.school;
  const l = s.level;
  if (s.kind === "UNIVERSITY" && data.crew) {
    const c = data.crew;
    return <section dir="rtl" lang="ar" className={box} data-testid="club-school" aria-label={`جروب ${c.crewName}`}>
      <StoryButton onOpen={openStory} seen={crewSeen} crew />
      {inviteCard}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[12px] font-bold text-[#e6d2c2]">
            <Users size={13} aria-hidden="true" />جروب جامعة · المستوى {ar(l.level)}</span>
          <h3 className="mt-1.5 text-[20px] font-black leading-7">{c.crewName}</h3>
          {c.university && <p className="flex items-center gap-1 text-[13.5px] text-[#e6d2c2]"><GraduationCap size={14} aria-hidden="true" />{c.university}</p>}
        </div>
        <div data-testid="club-school-percent" className="shrink-0 rounded-2xl bg-[#f5c451] px-3 py-2 text-center text-[#2a1420] shadow-[0_4px_0_#b8860b]">
          {l.open ? <><span className="block text-[26px] font-black leading-7">{ar(l.percent)}%</span><span className="block text-[11.5px] font-bold">خصمكم</span></>
            : <><span className="block text-[15px] font-black leading-6">لسه</span><span className="block text-[11.5px] font-bold">ما فتحش</span></>}
        </div>
      </div>
      <CrewBoard crew={c} percent={l.percent} open={l.open} verified={data.status === "VERIFIED"} busy={busy} demo={!!demo}
        onRemove={(memberId) => void crewCall("DELETE", { memberId })} />
      {data.status === "PENDING" && <Steps at={2} crew />}
      {data.status === "EXPIRED" && <p className="mt-4 rounded-2xl border border-[#f5c451]/40 bg-[#f5c451]/10 p-3 text-[14.5px] leading-6 text-[#ffe7c4]">
        سنة دراسية جديدة: ورّي الكاشير كارنيه السنة دي عشان ترجع تتحسب.</p>}
      {data.status === "VERIFIED" && <ul className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-perks">
        <li className="rounded-2xl bg-black/25 p-2.5 text-center"><Scissors size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
          <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.services.length ? data.services.map((x) => x.name).join(" أو ") : "الخدمات المختارة"}</span></li>
        <li className="rounded-2xl bg-black/25 p-2.5 text-center"><CalendarCheck size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
          <span className="mt-1 block text-[12.5px] font-bold leading-5">مرة في اليوم</span></li>
        <li className="rounded-2xl bg-black/25 p-2.5 text-center"><Wallet size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
          <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.capEgp ? `لحد ${ar(data.capEgp)} ج في الزيارة` : "على الفاتورة"}</span></li>
        <li className="col-span-3 flex items-center justify-center gap-2 rounded-2xl bg-[#f5c451]/10 p-2 text-[13px] font-bold text-[#ffe7c4]">
          <Coins size={15} aria-hidden="true" /> وبتكسب كوينز على اللي بتدفعه زي أي زيارة</li>
      </ul>}
      {data.board.length > 1 && <div className="mt-5">
        <p className="inline-flex items-center gap-2 text-[15px] font-black"><Trophy size={16} className="text-[#f5c451]" aria-hidden="true" />ترتيب الجروبات</p>
        <ol className="mt-2 space-y-1.5" data-testid="club-school-board">{data.board.map((b, i) => {
          const medal = ["bg-[#f5c451] text-[#2a1420]", "bg-[#d9dde1] text-[#1b1411]", "bg-[#cf9466] text-[#1b1411]"][i] ?? "bg-white/10 text-[#e6d2c2]";
          return <li key={b.id} className={"flex items-center gap-3 rounded-2xl px-3 py-2 text-[14px] " + (b.mine ? "border border-[#f5c451]/60 bg-[#f5c451]/12 font-black text-[#fff6ea]" : "bg-black/25 text-[#e6d2c2]")}>
            <span className={"grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-black " + medal}>{ar(i + 1)}</span>
            <span className="min-w-0 flex-1 truncate">{b.name}{b.mine ? " · إنت هنا" : ""}</span>
            <span className="shrink-0 tabular-nums">{ar(b.activeMembers)} · {ar(b.percent)}%</span></li>;
        })}</ol>
      </div>}
      {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void leave()} className="mt-4 h-11 w-full text-[14px] text-[#d8c0ad] underline underline-offset-4">
        اخرج من الجروب</button>}
      {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
      {overlay}
    </section>;
  }
  const nextAt = l.next?.members ?? null;
  const pct = l.next ? Math.min(100, Math.round((l.activeMembers / Math.max(1, l.next.members)) * 100)) : 100;
  return <section dir="rtl" lang="ar" className={box} data-testid="club-school" aria-label={`${kindName(s.kind)} ${s.name}`}>
    <StoryButton onOpen={openStory} seen={seen} />
    {inviteCard}

    <div className="mt-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[12px] font-bold text-[#e6d2c2]">
          {s.kind === "UNIVERSITY" ? <GraduationCap size={13} aria-hidden="true" /> : <School size={13} aria-hidden="true" />}{kindName(s.kind)} · المستوى {ar(l.level)}</span>
        <h3 className="mt-1.5 text-[20px] font-black leading-7">{s.name}</h3>
      </div>
      <div data-testid="club-school-percent" className="shrink-0 rounded-2xl bg-[#f5c451] px-3 py-2 text-center text-[#2a1420] shadow-[0_4px_0_#b8860b]">
        {l.open ? <><span className="block text-[26px] font-black leading-7">{ar(l.percent)}%</span><span className="block text-[11.5px] font-bold">خصمكم</span></>
          : <><span className="block text-[15px] font-black leading-6">لسه</span><span className="block text-[11.5px] font-bold">ما فتحش</span></>}
      </div>
    </div>

    <Stadium active={l.activeMembers} nextAt={nextAt} me={data.status === "VERIFIED"} />
    <p className="-mt-1 text-center text-[14px] text-[#e6d2c2]"><span className="text-[30px] font-black leading-9 text-[#fff6ea]">{ar(l.activeMembers)}</span> طالب نشط في المدرّج</p>

    {l.next && <div className="mt-3 rounded-2xl border border-white/10 bg-black/25 p-3">
      <div className="flex items-center justify-between text-[13px] font-bold">
        <span className="text-[#fff6ea]">{l.open ? `${ar(l.percent)}% دلوقتي` : "لسه ما فتحش"}</span>
        <span className="text-[#ffe7c4]">{ar(l.next.percent)}% عند {ar(l.next.members)} طالب</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={l.next.members} aria-valuenow={l.activeMembers}>
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#f5c451,#ffe08a)]" style={{ width: pct + "%" }} />
      </div>
      <p data-testid="club-school-next" className="mt-2 text-[14px] leading-6 text-[#ffe7c4]">
        {l.open ? `فاضل ${ar(l.next.membersNeeded)} طالب و${kindWord(s.kind)} توصل ${ar(l.next.percent)}%، وكل واحد نشط ياخد جوهرة.`
          : `فاضل ${ar(l.next.membersNeeded)} طالب ويفتح خصم ${ar(l.next.percent)}% ل${kindWord(s.kind)}.`}</p>
    </div>}

    {data.status === "PENDING" && <div data-testid="club-school-pending">
      <Steps at={2} />
      <p className="mt-2 text-[14px] leading-6 text-[#ffe7c4]">في زيارتك الجاية ورّي الكاشير الكارنيه بتاعك، وساعتها تتحسب في المدرّج وتاخد الخصم.</p>
    </div>}
    {data.status === "EXPIRED" && <p className="mt-4 rounded-2xl border border-[#f5c451]/40 bg-[#f5c451]/10 p-3 text-[14.5px] leading-6 text-[#ffe7c4]">
      سنة دراسية جديدة: ورّي الكاشير كارنيه السنة دي عشان ترجع تتحسب.</p>}

    {data.status === "VERIFIED" && <ul className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-perks">
      <li className="rounded-2xl bg-black/25 p-2.5 text-center"><Scissors size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
        <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.services.length ? data.services.map((x) => x.name).join(" أو ") : "الخدمات المختارة"}</span></li>
      <li className="rounded-2xl bg-black/25 p-2.5 text-center"><CalendarCheck size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
        <span className="mt-1 block text-[12.5px] font-bold leading-5">مرة في اليوم</span></li>
      <li className="rounded-2xl bg-black/25 p-2.5 text-center"><Wallet size={18} className="mx-auto text-[#f5c451]" aria-hidden="true" />
        <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.capEgp ? `لحد ${ar(data.capEgp)} ج في الزيارة` : "على الفاتورة"}</span></li>
      <li className="col-span-3 flex items-center justify-center gap-2 rounded-2xl bg-[#f5c451]/10 p-2 text-[13px] font-bold text-[#ffe7c4]">
        <Coins size={15} aria-hidden="true" /> وبتكسب كوينز على اللي بتدفعه زي أي زيارة</li>
    </ul>}

    {data.seats.length > 0 && <div className="mt-4">
      <p className="text-[13px] font-bold text-[#e6d2c2]">في المدرّج</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">{data.seats.slice(0, 12).map((n, i) =>
        <li key={i} className="rounded-full border border-[#f5c451]/30 bg-[#f5c451]/8 px-2.5 py-0.5 text-[13px] text-[#fff6ea]">{n}</li>)}
        {data.seats.length > 12 && <li className="rounded-full bg-white/8 px-2.5 py-0.5 text-[13px] text-[#e6d2c2]">+{ar(data.seats.length - 12)}</li>}</ul>
    </div>}

    <button type="button" onClick={() => void share()} data-testid="club-school-share"
      className="mt-4 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#f5c451] text-[17px] font-black text-[#2a1420] shadow-[0_5px_0_#b8860b] active:translate-y-[4px] active:shadow-[0_1px_0_#b8860b]">
      <Share2 size={19} aria-hidden="true" />{shared ? "اتنسخ، ابعته لزمايلك" : "ادعي زمايلك"}</button>

    {data.board.length > 1 && <div className="mt-5">
      <p className="inline-flex items-center gap-2 text-[15px] font-black"><Trophy size={16} className="text-[#f5c451]" aria-hidden="true" />ترتيب {s.kind === "UNIVERSITY" ? "الجامعات" : "المدارس"}</p>
      <ol className="mt-2 space-y-1.5" data-testid="club-school-board">{data.board.map((b, i) => {
        const medal = ["bg-[#f5c451] text-[#2a1420]", "bg-[#d9dde1] text-[#1b1411]", "bg-[#cf9466] text-[#1b1411]"][i] ?? "bg-white/10 text-[#e6d2c2]";
        return <li key={b.id} className={"flex items-center gap-3 rounded-2xl px-3 py-2 text-[14px] " + (b.mine ? "border border-[#f5c451]/60 bg-[#f5c451]/12 font-black text-[#fff6ea]" : "bg-black/25 text-[#e6d2c2]")}>
          <span className={"grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-black " + medal}>{ar(i + 1)}</span>
          <span className="min-w-0 flex-1 truncate">{b.name}{b.mine ? " · إنت هنا" : ""}</span>
          <span className="shrink-0 tabular-nums">{ar(b.activeMembers)} · {ar(b.percent)}%</span></li>;
      })}</ol>
    </div>}

    {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void leave()} className="mt-4 h-11 w-full text-[14px] text-[#d8c0ad] underline underline-offset-4">
      اخترت غلط؟ غيّر المدرسة</button>}
    {error && <p role="alert" className="mt-3 text-sm text-[#ffd9d4]">{error}</p>}
    {overlay}
  </section>;
}
