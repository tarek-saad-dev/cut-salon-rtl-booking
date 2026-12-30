"use client";
import { useClubLanguage, type ClubLanguage, pickClubText } from "./clubLanguage";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarCheck, Check, Coins, GraduationCap, School, Scissors, Search, Trophy, Users, Wallet } from "lucide-react";
import type { ClubCrewPreview, ClubSchool, ClubSchoolSearch } from "@/lib/club/clubSchool";
import { useClubFun } from "./fun/ClubFunContext";
import { StoryOverlay } from "./CutClubStory";
import { CrewBoard, CrewInvite, CrewJoin, clearInvite, crewMessage, readInvite } from "./UniversityCrew";
import { NextStep, StoryRing, StudentDoors, THEME, cardBox, type Action, type StudentKind } from "./studentTheme";

type Kind = StudentKind;
type Status = "loading" | "hidden" | "ready";
const count = (lang:ClubLanguage,n:number) => n.toLocaleString(lang==="en"?"en-US":"ar-EG");
const STORY = "/cut-club-school-story.html?embed=1";
const STORY_EN = "/cut-club-school-story-en.html?embed=1";
const SEEN = "cutclub-school-story-seen-v1";
const CREW_STORY = "/cut-club-crew-story.html?embed=1";
const CREW_STORY_EN = "/cut-club-crew-story-en.html?embed=1";
const CREW_SEEN = "cutclub-crew-story-seen-v1";
const BOOK = "/book";

const MESSAGES: Record<string, [string,string]> = {
  SCHOOL_DISABLED: ["المدرسة دي مش متاحة في CUT CLUB.","This school is not available in CUT CLUB."],
  SCHOOL_NAME_INVALID: ["اكتب اسم المدرسة كامل.","Enter the full school name."],
  TOO_MANY_NEW_SCHOOLS: ["ضفت مدارس جديدة كتير الشهر ده. اختار من القايمة.","You've added too many new schools this month. Choose from the list."],
  CHANGE_AT_CASHIER: ["كارنيهك متأكد على مدرسة أو جروب تاني. عشان تغيّر، قول للكاشير في زيارتك الجاية.","Your student ID is verified for another school or crew. Ask the cashier on your next visit to change it."],
  USE_CREW: ["الجامعات بقت جروبات: أسس جروب أو ادخل بكود صاحبك.","Universities use crews: create a crew or join with a friend's code."],
};
const say = (lang: ClubLanguage, code?: string) => {
  const pair = typeof code === "string" && Object.prototype.hasOwnProperty.call(MESSAGES, code) ? MESSAGES[code] : undefined;
  return Array.isArray(pair) && pair.length === 2 && typeof pair[0] === "string" && typeof pair[1] === "string"
    ? pickClubText(lang, pair[0], pair[1]) : crewMessage(code, lang);
};

/** The preview page plays with these samples and makes no calls. */
const SAMPLE: ClubSchool = {
  ok: true, status: "VERIFIED", expiresOn: "2027-08-31", capEgp: 75,
  school: { id: 1, kind: "SCHOOL", name: "مدرسة النصر الثانوية", status: "ACTIVE",
    level: { level: 2, percent: 10, activeMembers: 12, open: true, maxPercent: 40, next: { level: 3, members: 20, percent: 15, membersNeeded: 8 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد"],
  board: [{ id: 1, name: "مدرسة النصر الثانوية", activeMembers: 12, percent: 10, mine: true }, { id: 2, name: "الرمل الثانوية", activeMembers: 9, percent: 5, mine: false }, { id: 3, name: "سان مارك", activeMembers: 6, percent: 5, mine: false }],
  services: [{ proId: 9, name: "حلاقة شعر" }, { proId: 20, name: "شعر ودقن" }],
};
const crewMember = (name: string, state: "COUNTS" | "IDLE" | "WAITING" | "RENEW", extra: Partial<{ memberId: number; founder: boolean; me: boolean }> = {}) =>
  ({ memberId: extra.memberId ?? null, name, checked: state === "COUNTS" || state === "IDLE", state, founder: !!extra.founder, me: !!extra.me });
/** A crew of 10: 7 counting (you, the founder, among them), 1 idle, 2 waiting for the card. */
const SAMPLE_CREW: ClubSchool = {
  ...SAMPLE, capEgp: 50,
  school: { id: 7, kind: "UNIVERSITY", name: "شلة هندسة · جامعة طنطا", status: "ACTIVE",
    level: { level: 1, percent: 7, activeMembers: 7, open: true, maxPercent: 20, next: { level: 1, members: 8, percent: 8, membersNeeded: 1 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"],
  board: [{ id: 7, name: "شلة هندسة · جامعة طنطا", activeMembers: 7, percent: 7, mine: true }, { id: 8, name: "تجارة 2027 · جامعة طنطا", activeMembers: 5, percent: 5, mine: false }, { id: 9, name: "الصيادلة · جامعة الدلتا", activeMembers: 3, percent: 3, mine: false }],
  crew: { code: "TK7H2Q", crewName: "شلة هندسة", university: "جامعة طنطا", isFounder: true, maxMembers: 20, percentPerMember: 1, minMembersToOpen: 2, milestones: [5, 10, 15, 20], seatsTaken: 10,
    members: [
      crewMember("عمر", "COUNTS", { founder: true, me: true }),
      ...["أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"].map((n) => crewMember(n, "COUNTS")),
      crewMember("سيف", "IDLE"), crewMember("حسن", "WAITING", { memberId: 31 }), crewMember("مروان", "WAITING", { memberId: 32 }),
    ] },
};
/** A crew someone just founded: only them, waiting for the card. */
const SAMPLE_CREW_SOLO: ClubSchool = {
  ...SAMPLE_CREW, status: "PENDING", board: [],
  school: { ...SAMPLE_CREW.school!, level: { level: 0, percent: 0, activeMembers: 0, open: false, maxPercent: 20, next: { level: 0, members: 2, percent: 2, membersNeeded: 2 } } },
  crew: { ...SAMPLE_CREW.crew!, seatsTaken: 1, members: [crewMember("عمر", "WAITING", { founder: true, me: true })] },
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
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const seats = useMemo(() => seatLayout(), []);
  const lit = Math.min(active, seats.length);
  const goal = nextAt ? Math.min(nextAt, seats.length) : null;
  return <svg viewBox="0 0 360 200" role="img" aria-label={tx(`${ar(active)} طالب نشط في المدرّج`,`${ar(active)} active students in the stadium`)} className="mx-auto mt-2 w-full max-w-[25rem]" data-testid="club-school-stadium">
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


function Steps({ at, kind }: { at: 1 | 2 | 3; kind: Kind }) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const t = THEME[kind];
  const items = [kind === "UNIVERSITY" ? tx("دخلت الجروب","Joined the crew") : tx("اخترت المدرسة","Chose your school"), tx("ورّي الكارنيه للكاشير","Show your student ID to the cashier"), tx("خصمك يشتغل","Your discount activates")];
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

function Perks({ kind, data }: { kind: Kind; data: ClubSchool }) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const t = THEME[kind];
  const tile = "rounded-2xl p-2.5 text-center " + t.panel;
  return <ul className="mt-4 grid grid-cols-3 gap-2" data-testid="club-school-perks">
    <li className={tile}><Scissors size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.services.length ? data.services.map((x) => x.name).join(tx(" أو "," or ")) : tx("الخدمات المختارة","Selected services")}</span></li>
    <li className={tile}><CalendarCheck size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">{tx("مرة في اليوم","Once a day")}</span></li>
    <li className={tile}><Wallet size={18} className={"mx-auto " + t.accentIcon} aria-hidden="true" />
      <span className="mt-1 block text-[12.5px] font-bold leading-5">{data.capEgp ? tx(`لحد ${ar(data.capEgp)} ج في الزيارة`,`Up to EGP ${ar(data.capEgp)} per visit`) : tx("على الفاتورة","On the bill")}</span></li>
    <li className={"col-span-3 flex items-center justify-center gap-2 rounded-2xl p-2 text-[13px] font-bold " + t.panel + " " + t.accentText}>
      <Coins size={15} aria-hidden="true" />{tx("وبتكسب كوينز على اللي بتدفعه زي أي زيارة","Earn coins on what you pay, like any visit")}</li>
  </ul>;
}

function Board({ kind, board }: { kind: Kind; board: ClubSchool["board"] }) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const t = THEME[kind];
  if (board.length < 2) return null;
  return <div className="mt-5">
    <p className="inline-flex items-center gap-2 text-[15px] font-black"><Trophy size={16} className={t.accentIcon} aria-hidden="true" />{kind === "UNIVERSITY" ? tx("ترتيب الجروبات","Crew rankings") : tx("ترتيب المدارس","School rankings")}</p>
    <ol className="mt-2 space-y-1.5" data-testid="club-school-board">{board.map((b, i) => {
      const medal = ["bg-[#f5c451] text-[#2a1420]", "bg-[#d9dde1] text-[#1b1411]", "bg-[#cf9466] text-[#1b1411]"][i] ?? "bg-white/10";
      return <li key={b.id} className={"flex items-center gap-3 rounded-2xl px-3 py-2 text-[14px] " + (b.mine ? "border font-black " + t.step : t.panel + " " + t.soft)}>
        <span className={"grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-black " + medal}>{ar(i + 1)}</span>
        <span className="min-w-0 flex-1 truncate">{b.name}{b.mine ? tx(" · إنت هنا"," · You are here") : ""}</span>
        <span className="shrink-0 tabular-nums">{ar(b.activeMembers)} · {ar(b.percent)}%</span></li>;
    })}</ol>
  </div>;
}

/** The one thing a school member should do now. */
function schoolNextStep(data: ClubSchool, share: () => void, lang:ClubLanguage): { title: string; body: string; action: Action; secondary?: Action } {
  const tx=(a:string,b:string)=>pickClubText(lang,a,b);
  const ar=(n:number)=>count(lang,n);
  const l = data.school!.level;
  const book: Action = { label: tx("احجز زيارتك","Book your visit"), href: BOOK, testId: "club-school-book" };
  const invite: Action = { label: tx("ادعي زمايلك","Invite classmates"), onClick: share, testId: "club-school-share" };
  if (data.status === "PENDING") return { title: tx("ورّي كارنيه المدرسة للكاشير","Show your school ID to the cashier"), body: tx("في زيارتك الجاية. ساعتها تتحسب في المدرّج، وتاخد خصم المدرسة لو فتح.","On your next visit. You'll count toward the stadium and receive the school discount if unlocked."), action: book, secondary: { label: tx("وادعي زمايلك يزوّدوا الخصم","Invite classmates to increase the discount"), onClick: share } };
  if (data.status === "EXPIRED") return { title: tx("ورّي كارنيه السنة دي للكاشير","Show this year's student ID to the cashier"), body: tx("تأكيد السنة اللي فاتت خلص. أول ما الكاشير يشوف الجديد، ترجع تتحسب.","Last year's verification expired. Once the cashier checks your new ID, you'll count again."), action: book };
  if (!l.open) return { title: tx(`فاضل ${ar(l.next?.membersNeeded ?? 0)} طالب ويفتح الخصم`,`${ar(l.next?.membersNeeded ?? 0)} more students to unlock the discount`), body: tx(`الخصم بيفتح عند ${ar(l.next?.members ?? 5)} طلاب متأكدين. ابعت لزمايلك.`,`The discount unlocks at ${ar(l.next?.members ?? 5)} verified students. Invite classmates.`), action: invite };
  return { title: tx(`خصمك ${ar(l.percent)}% جاهز`,`Your ${ar(l.percent)}% discount is ready`), body: l.next ? tx(`استخدمه في زيارتك الجاية. ولو زاد ${ar(l.next.membersNeeded)} طالب، يبقى ${ar(l.next.percent)}%.`,`Use it next visit. With ${ar(l.next.membersNeeded)} more students, it becomes ${ar(l.next.percent)}%.`) : tx("استخدمه في زيارتك الجاية.","Use it on your next visit."), action: book, secondary: l.next ? { label: tx("ادعي زمايلك","Invite classmates"), onClick: share } : undefined };
}

/**
 * Students in CUT CLUB. A student with nothing yet picks a door (school or university), each with its
 * own look; a member sees one clear next step at the top. Schools fill a stadium; university crews fill a
 * circle of friends. Hidden while schools are off.
 */
export default function SchoolStadium() {
  const {lang,dir,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const { demo } = useClubFun();
  const [data, setData] = useState<ClubSchool | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [path, setPath] = useState<Kind | null>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ClubSchoolSearch>([]);
  const [shared, setShared] = useState(false);
  const [story, setStory] = useState(false);
  const [seen, setSeen] = useState({ SCHOOL: true, UNIVERSITY: true });
  const [invite, setInvite] = useState<{ code: string; preview: ClubCrewPreview } | null>(null);

  useEffect(() => {
    try { setSeen({ SCHOOL: window.localStorage.getItem(SEEN) === "1", UNIVERSITY: window.localStorage.getItem(CREW_SEEN) === "1" }); }
    catch { setSeen({ SCHOOL: false, UNIVERSITY: false }); }
  }, []);
  const storyKind: Kind = data?.school?.kind ?? path ?? (invite ? "UNIVERSITY" : "SCHOOL");
  const openStory = () => {
    setStory(true); setSeen((s) => ({ ...s, [storyKind]: true }));
    try { window.localStorage.setItem(storyKind === "UNIVERSITY" ? CREW_SEEN : SEEN, "1"); } catch { /* private mode */ }
  };

  const load = (init?: RequestInit, url = "/api/club/school") => fetch(url, { credentials: "same-origin", cache: "no-store", ...init })
    .then(async (r) => {
      const body = await r.json().catch(() => null) as (ClubSchool & { code?: string }) | { ok: false; code?: string } | null;
      if (!r.ok || !body || body.ok !== true) {
        // A first load that fails (signed out, schools off, cashier down) hides the card: the rest of CUT CLUB
        // stays as it is. A later failure (a wrong code, a full crew) keeps the card and says why.
        setStatus((cur) => { if (cur !== "loading") setError((body as { code?: string } | null)?.code ?? "UNKNOWN"); return cur === "loading" ? "hidden" : cur; });
        return;
      }
      setData(body); setStatus("ready"); setError("");
    })
    .catch(() => setStatus((cur) => (cur === "loading" ? "hidden" : cur)));

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!demo) { void load(); return; }
    // The preview can show each state: ?school=join|school-join|crew-join|crew-invite|pending|crew|crew-solo.
    const v = new URLSearchParams(window.location.search).get("school");
    const none = { ...SAMPLE, status: "NONE" as const, school: null, seats: [], board: [] };
    setData(v === "join" || v === "school-join" || v === "crew-join" || v === "crew-invite" ? none
      : v === "pending" ? { ...SAMPLE, status: "PENDING" } : v === "crew" ? SAMPLE_CREW : v === "crew-solo" ? SAMPLE_CREW_SOLO : SAMPLE);
    if (v === "school-join") setPath("SCHOOL");
    if (v === "crew-join") setPath("UNIVERSITY");
    if (v === "crew-invite") setInvite({ code: "TK7H2Q", preview: SAMPLE_INVITE });
    setStatus("ready");
  }, [demo]);

  // A friend's invite link (kept through sign-in): show who asked and how full the crew is.
  useEffect(() => {
    if (demo || status !== "ready") return;
    const code = readInvite();
    if (!code || data?.crew?.code === code) { if (code) clearInvite(); setInvite(null); return; }
    let live = true;
    fetch(`/api/club/crew?code=${code}`, { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json()).then((b) => { if (!live) return; if (b?.ok) setInvite({ code, preview: b.crew }); else clearInvite(); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [demo, status, data?.crew?.code]);

  useEffect(() => {
    if (demo || !data || data.status !== "NONE" || path !== "SCHOOL" || q.trim().length < 2) { setFound([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/club/schools?kind=SCHOOL&q=${encodeURIComponent(q.trim())}`, { credentials: "same-origin", cache: "no-store", signal: c.signal })
        .then((r) => r.json()).then((b) => { if (b?.ok) setFound(b.schools); }).catch(() => undefined);
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [q, path, data, demo]);

  if (status === "hidden") return null;
  if (status === "loading" || !data) return <div role="status" className={cardBox("SCHOOL") + " text-sm"}>{tx("جاري التحميل…","Loading…")}</div>;

  const overlay = story && (storyKind === "UNIVERSITY"
    ? <StoryOverlay onClose={() => setStory(false)} src={lang === "en" ? CREW_STORY_EN : CREW_STORY} title={tx("إزاي جروب الجامعة بيشتغل في CUT CLUB","How university crews work in CUT CLUB")} />
    : <StoryOverlay onClose={() => setStory(false)} src={lang === "en" ? STORY_EN : STORY} title={tx("إزاي المدارس بتشتغل في CUT CLUB","How schools work in CUT CLUB")} />);
  const call = async (method: "POST" | "DELETE", body: unknown, url: string) => {
    if (demo) return;
    setBusy(true); setError("");
    await load({ method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }, url);
    setBusy(false);
  };
  const acceptInvite = async () => { if (!invite) return; await call("POST", { action: "join", code: invite.code }, "/api/club/crew"); clearInvite(); setInvite(null); };
  const dropInvite = () => { clearInvite(); setInvite(null); };
  const leave = async () => { if (demo) return; setBusy(true); await load({ method: "DELETE" }); setBusy(false); setPath(null); };
  const errorLine = error && <p role="alert" className="mt-3 rounded-2xl bg-[#3a1420] p-3 text-[14px] text-[#ffd9d4]">{say(lang,error)}</p>;
  const lockedElsewhere = data.status === "VERIFIED" && !!data.school && data.crew?.code !== invite?.code;
  const inviteCard = invite && <CrewInvite code={invite.code} preview={invite.preview} busy={busy} lockedElsewhere={lockedElsewhere} moving={!!data.school}
    onJoin={() => void acceptInvite()} onDismiss={dropInvite} />;

  // ---------- no school or crew yet ----------
  if (data.status === "NONE" || !data.school) {
    if (invite) return <section dir={dir} lang={lang} className={cardBox("UNIVERSITY")} data-testid="club-school-join" aria-label={tx("دعوة لجروب جامعة","University crew invite")}>
      <StoryRing kind="UNIVERSITY" seen={seen.UNIVERSITY} onOpen={openStory} />
      {inviteCard}
      {errorLine}
      <button type="button" onClick={dropInvite} className={"mt-2 h-10 w-full text-[13.5px] underline underline-offset-4 " + THEME.UNIVERSITY.soft}>{tx("مش في الجروب ده؟ اختار مدرستك أو جروب تاني","Not in this crew? Choose your school or another crew")}</button>
      {overlay}
    </section>;

    if (!path) return <section dir={dir} lang={lang} className={"mt-6 rounded-[28px] border border-white/10 bg-[#140e13] p-4 text-[#fff6ea] sm:p-5"} data-testid="club-school-join" aria-label={tx("طالب؟","Student?")}>
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#fff6ea]"><GraduationCap size={24} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h3 className="text-[19px] font-black leading-7">{tx("طالب؟ خد خصم مع زمايلك","Student? Earn a discount with classmates")}</h3>
          <p className="mt-1 text-[14.5px] leading-6 text-[#e6d2c2]">{tx("اختار إنت فين. الخصم بيكبر كل ما زمايلك يزيدوا، وكوينزك شغالة زي ما هي.","Choose where you study. Your discount grows as classmates join, and your coins work as usual.")}</p>
        </div>
      </div>
      <StudentDoors onPick={(k) => { setPath(k); setError(""); }} />
    </section>;

    const back = <button type="button" onClick={() => { setPath(null); setError(""); setQ(""); }} data-testid="club-school-back"
      className={"mb-3 inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-bold " + THEME[path].panel}><ArrowRight size={16} aria-hidden="true" />{tx("رجوع","Back")}</button>;

    if (path === "UNIVERSITY") return <section dir={dir} lang={lang} className={cardBox("UNIVERSITY")} data-testid="club-school-join" aria-label={tx("جروب الجامعة","University crew")}>
      {back}
      <StoryRing kind="UNIVERSITY" seen={seen.UNIVERSITY} onOpen={openStory} />
      <h3 className="mt-4 flex items-center gap-2 text-[20px] font-black"><Users size={20} className={THEME.UNIVERSITY.accentIcon} aria-hidden="true" />{tx("جروب الجامعة","University crew")}</h3>
      <CrewJoin busy={busy} error={error?say(lang,error):""}
        onCreate={(crewName, university) => void call("POST", { action: "create", crewName, university }, "/api/club/crew")}
        onJoin={(code) => void call("POST", { action: "join", code }, "/api/club/crew")} />
      {overlay}
    </section>;

    const exact = found.some((f) => f.name.trim() === q.trim());
    const t = THEME.SCHOOL;
    return <section dir={dir} lang={lang} className={cardBox("SCHOOL")} data-testid="club-school-join" aria-label={tx("مدرستك","Your school")}>
      {back}
      <StoryRing kind="SCHOOL" seen={seen.SCHOOL} onOpen={openStory} />
      <h3 className="mt-4 flex items-center gap-2 text-[20px] font-black"><School size={20} className={t.accentIcon} aria-hidden="true" />{tx("اكتب اسم مدرستك","Enter your school name")}</h3>
      <p className={"mt-1 text-[14px] leading-6 " + t.soft}>{tx("دوّر عليها واضغط «انضم». مش لاقيها؟ ضيفها في ثانية.","Find it and tap Join. Can't find it? Add it in seconds.")}</p>
      <label className="mt-3 flex h-14 items-center gap-2 rounded-2xl border-2 border-white/15 bg-black/30 px-3 focus-within:border-[#f5c451]">
        <Search size={18} className={t.soft} aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder={tx("مثلًا: مدرسة النصر","For example: El Nasr School")}
          className="h-full flex-1 bg-transparent text-[16px] text-[#fff6ea] placeholder:text-[#bfa99a] outline-none" data-testid="club-school-search" />
      </label>
      {found.length > 0 && <ul className="mt-2 space-y-2">{found.map((f) => <li key={f.id}>
        <button type="button" disabled={busy} onClick={() => void call("POST", { schoolId: f.id }, "/api/club/school")} data-testid="club-school-pick"
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 text-start hover:border-[#f5c451]/60">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/8 text-[#f5c451]"><School size={17} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{f.name}</span>
            <span className={"block text-[12.5px] " + t.soft}>{tx(`${ar(f.activeMembers)} طالب`,`${ar(f.activeMembers)} students`)}{f.open ? tx(` · خصم ${ar(f.percent)}%`,` · ${ar(f.percent)}% discount`) : tx(" · لسه بيتملى"," · Still filling up")}</span></span>
          <span className={"rounded-full px-3 py-1.5 text-[13.5px] font-black " + t.chip}>{tx("انضم","Join")}</span>
        </button></li>)}</ul>}
      {q.trim().length >= 3 && !exact && <button type="button" disabled={busy}
        onClick={() => void call("POST", { name: q.trim(), kind: "SCHOOL" }, "/api/club/school")} data-testid="club-school-add"
        className="mt-2 h-14 w-full rounded-2xl border-2 border-dashed border-[#f5c451]/70 text-[15.5px] font-black text-[#ffe7c4]">
        {tx(`مش لاقيها؟ ضيف «${q.trim()}»`,`Can’t find it? Add “${q.trim()}”`)}</button>}
      {errorLine}
      <Steps at={1} kind="SCHOOL" />
      {overlay}
    </section>;
  }

  const s = data.school;
  const l = s.level;

  // ---------- university crew ----------
  if (s.kind === "UNIVERSITY" && data.crew) {
    const c = data.crew;
    const t = THEME.UNIVERSITY;
    return <section dir={dir} lang={lang} className={cardBox("UNIVERSITY")} data-testid="club-school" aria-label={tx(`جروب ${c.crewName}`,`Crew ${c.crewName}`)}>
      <StoryRing kind="UNIVERSITY" seen={seen.UNIVERSITY} onOpen={openStory} />
      {inviteCard}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold " + t.panel + " " + t.soft}>
            <Users size={13} aria-hidden="true" />{tx("جروب جامعة","University crew")}{l.level > 0 ? tx(` · المستوى ${ar(l.level)}`,` · Level ${ar(l.level)}`) : ""}</span>
          <h3 className="mt-1.5 text-[21px] font-black leading-7">{c.crewName}</h3>
          {c.university && <p className={"flex items-center gap-1 text-[13.5px] " + t.soft}><GraduationCap size={14} aria-hidden="true" />{c.university}</p>}
        </div>
        <div data-testid="club-school-percent" className={"shrink-0 rounded-2xl px-3 py-2 text-center " + t.primary}>
          {l.open ? <><span className="block text-[26px] font-black leading-7">{ar(l.percent)}%</span><span className="block text-[11.5px] font-bold">{tx("خصمكم","Your discount")}</span></>
            : <><span className="block text-[15px] font-black leading-6">{tx("لسه","Not yet")}</span><span className="block text-[11.5px] font-bold">{tx("ما بدأش","Started")}</span></>}
        </div>
      </div>
      <CrewBoard crew={c} percent={l.percent} open={l.open} busy={busy} demo={!!demo}
        onRemove={(memberId) => void call("DELETE", { memberId }, "/api/club/crew")} />
      {data.status === "VERIFIED" && <Perks kind="UNIVERSITY" data={data} />}
      <Board kind="UNIVERSITY" board={data.board} />
      {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void leave()} className={"mt-4 h-11 w-full text-[14px] underline underline-offset-4 " + t.soft}>
        {tx("دخلت جروب غلط؟ اخرج منه","Joined the wrong crew? Leave it")}</button>}
      {errorLine}
      {overlay}
    </section>;
  }

  // ---------- school ----------
  const t = THEME.SCHOOL;
  const nextAt = l.next?.members ?? null;
  const pct = l.next ? Math.min(100, Math.round((l.activeMembers / Math.max(1, l.next.members)) * 100)) : 100;
  const share = async () => {
    const text = tx(`انا في ${s.name} على CUT CLUB. كل ما نبقى أكتر الخصم بيكبر لينا كلنا. سجّل في CUT CLUB واختار نفس المدرسة: https://cutsaloon.com/club`,`I’m at ${s.name} on CUT CLUB. The more classmates join, the bigger our discount. Sign up and choose the same school: https://cutsaloon.com/club`);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared(true); }
    } catch { /* closed */ }
  };
  const step = schoolNextStep(data, () => void share(),lang);
  return <section dir={dir} lang={lang} className={cardBox("SCHOOL")} data-testid="club-school" aria-label={tx(`مدرسة ${s.name}`,`School ${s.name}`)}>
    <StoryRing kind="SCHOOL" seen={seen.SCHOOL} onOpen={openStory} />
    {inviteCard}
    <div className="mt-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold " + t.panel + " " + t.soft}>
          <School size={13} aria-hidden="true" />{tx("مدرسة","School")}{l.level > 0 ? tx(` · المستوى ${ar(l.level)}`,` · Level ${ar(l.level)}`) : ""}</span>
        <h3 className="mt-1.5 text-[20px] font-black leading-7">{s.name}</h3>
      </div>
      <div data-testid="club-school-percent" className={"shrink-0 rounded-2xl px-3 py-2 text-center " + t.primary}>
        {l.open ? <><span className="block text-[26px] font-black leading-7">{ar(l.percent)}%</span><span className="block text-[11.5px] font-bold">{tx("خصمكم","Your discount")}</span></>
          : <><span className="block text-[15px] font-black leading-6">{tx("لسه","Not yet")}</span><span className="block text-[11.5px] font-bold">{tx("ما فتحش","Unlocked")}</span></>}
      </div>
    </div>

    <NextStep kind="SCHOOL" title={step.title} body={step.body} action={step.action} secondary={step.secondary} />
    {shared && <p className="mt-2 text-center text-[13.5px] font-bold text-[#ffe7c4]">{tx("اتنسخ، ابعته لزمايلك","Copied! Send it to your classmates")}</p>}

    <Stadium active={l.activeMembers} nextAt={nextAt} me={data.status === "VERIFIED"} />
    <p className={"-mt-1 text-center text-[14px] " + t.soft}><span className="text-[30px] font-black leading-9 text-[#fff6ea]">{ar(l.activeMembers)}</span> {tx("طالب نشط في المدرّج","active students in the stadium")}</p>

    {l.next && <div className={"mt-3 rounded-2xl border p-3 " + t.line + " " + t.panel}>
      <div className="flex items-center justify-between text-[13px] font-bold">
        <span>{l.open ? tx(`${ar(l.percent)}% دلوقتي`,`${ar(l.percent)}% now`) : tx("لسه ما فتحش","Not unlocked yet")}</span>
        <span className={t.accentText}>{tx(`${ar(l.next.percent)}% عند ${ar(l.next.members)} طالب`,`${ar(l.next.percent)}% at ${ar(l.next.members)} students`)}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={l.next.members} aria-valuenow={l.activeMembers}>
        <div className="h-full rounded-full bg-[linear-gradient(90deg,#f5c451,#ffe08a)]" style={{ width: pct + "%" }} />
      </div>
      <p data-testid="club-school-next" className={"mt-2 text-[14px] leading-6 " + t.accentText}>
        {l.open ? tx(`فاضل ${ar(l.next.membersNeeded)} طالب ومدرستك توصل ${ar(l.next.percent)}%، وكل واحد نشط ياخد جوهرة.`,`${ar(l.next.membersNeeded)} more students to reach ${ar(l.next.percent)}%, and each active student earns a gem.`)
          : tx(`فاضل ${ar(l.next.membersNeeded)} طالب ويفتح خصم ${ar(l.next.percent)}% لمدرستك.`,`${ar(l.next.membersNeeded)} more students to unlock your school’s ${ar(l.next.percent)}% discount.`)}</p>
    </div>}

    {data.status === "PENDING" && <div data-testid="club-school-pending"><Steps at={2} kind="SCHOOL" /></div>}
    {data.status === "VERIFIED" && <Perks kind="SCHOOL" data={data} />}

    {data.seats.length > 0 && <div className="mt-4">
      <p className={"text-[13px] font-bold " + t.soft}>{tx("في المدرّج","In the stadium")}</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">{data.seats.slice(0, 12).map((n, i) =>
        <li key={i} className="rounded-full border border-[#f5c451]/30 bg-[#f5c451]/8 px-2.5 py-0.5 text-[13px]">{n}</li>)}
        {data.seats.length > 12 && <li className={"rounded-full bg-white/8 px-2.5 py-0.5 text-[13px] " + t.soft}>+{ar(data.seats.length - 12)}</li>}</ul>
    </div>}

    <Board kind="SCHOOL" board={data.board} />
    {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void leave()} className={"mt-4 h-11 w-full text-[14px] underline underline-offset-4 " + t.soft}>
      {tx("اخترت غلط؟ غيّر المدرسة","Chose the wrong school? Change it")}</button>}
    {errorLine}
    {overlay}
  </section>;
}
