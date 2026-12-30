"use client";
/**
 * The school page (/club/school) and the university crew page (/club/crew). Each is its own place with
 * its own colors, set out like a game: a HUD with the level and the discount, one mission to do now,
 * the arena (a stadium for schools, a circle of friends for crews), the quest log, the level road and
 * the podium. A student with nothing yet gets that page's way in; a student who is in the other one
 * gets one button to go there.
 */
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, GraduationCap, Search, School, Sparkles, Users } from "lucide-react";
import type { ClubSchool, ClubSchoolSearch } from "@/lib/club/clubSchool";
import { StoryOverlay } from "../CutClubStory";
import { Perks, Stadium, Steps, schoolNextStep } from "../SchoolStadium";
import { CrewBoard, CrewInvite, CrewJoin, crewNextStep, seatState, shareCrew } from "../UniversityCrew";
import { NextStep, StoryRing, THEME, type StudentKind } from "../studentTheme";
import { Hud, LevelRoad, LevelUp, Podium, QuestLog, useLevelUp, type Quest, type RoadNode } from "./GameBits";
import { useStorySeen, useStudent } from "./useStudent";

export type StudentPlace = "home" | "school" | "crew";
const ar = (n: number) => n.toLocaleString("ar-EG");
/** The cashier's default school levels (members, percent). The member's own level and next one come from the cashier. */
const SCHOOL_LEVELS: readonly [number, number][] = [[5, 5], [10, 10], [20, 15], [30, 20], [45, 25], [60, 30], [80, 35], [100, 40]];
const STORY = { SCHOOL: "/cut-club-school-story.html?embed=1", UNIVERSITY: "/cut-club-crew-story.html?embed=1" } as const;
const STORY_TITLE = { SCHOOL: "إزاي المدارس بتشتغل في CUT CLUB", UNIVERSITY: "إزاي جروب الجامعة بيشتغل في CUT CLUB" } as const;
const MISSION = "مهمتك دلوقتي";

/** Marks the first step not done as the one to do now and locks the rest. */
function sequence(items: readonly (Omit<Quest, "state"> & { done: boolean })[]): Quest[] {
  let nowGiven = false;
  return items.map(({ done, ...q }) => {
    if (done) return { ...q, state: "done" };
    if (!nowGiven) { nowGiven = true; return { ...q, state: "now" }; }
    return { ...q, state: "locked" };
  });
}
/** Reached stops are filled; the first one not reached glows as the next. */
function road(stops: readonly { members: number; percent: number; gem?: boolean }[], at: number): RoadNode[] {
  let next = false;
  return stops.map((s) => {
    if (at >= s.members) return { ...s, state: "done" };
    if (!next) { next = true; return { ...s, state: "now" }; }
    return { ...s, state: "locked" };
  });
}

export function schoolRoad(l: NonNullable<ClubSchool["school"]>["level"]): RoadNode[] {
  const fits = !l.next || SCHOOL_LEVELS.some(([m, p]) => m === l.next!.members && p === l.next!.percent);
  const stops = (fits ? SCHOOL_LEVELS : [...(l.next ? [[l.next.members, l.next.percent] as [number, number]] : [])])
    .filter(([, p]) => p <= l.maxPercent).map(([members, percent]) => ({ members, percent, gem: true }));
  return road(stops, l.activeMembers);
}

export function schoolQuests(data: ClubSchool): Quest[] {
  const l = data.school!.level;
  const verified = data.status === "VERIFIED";
  return sequence([
    { id: "join", title: "اختار مدرستك", done: true },
    { id: "card", title: data.status === "EXPIRED" ? "ورّي كارنيه السنة دي للكاشير" : "ورّي كارنيه المدرسة للكاشير", detail: "مرة واحدة في أي زيارة", done: verified },
    { id: "open", title: l.open ? `الخصم فتح لمدرستك` : `الخصم يفتح عند ${ar(l.next?.members ?? 5)} طلاب`, detail: l.open ? undefined : "ابعت لزمايلك يختاروا نفس المدرسة", reward: "يفتح الخصم", done: l.open },
    l.next || !l.open
      ? { id: "level", title: l.open && l.next ? `وصّلوا ${ar(l.next.members)} طالب` : "وصّلوا المستوى الجاي", detail: "كل طالب نشط ياخد جوهرة", reward: l.next ? `${ar(l.next.percent)}%` : undefined, done: false }
      : { id: "level", title: `وصلتوا لأعلى خصم ${ar(l.percent)}%`, reward: "+جوهرة", done: true },
  ]);
}

type Crew = NonNullable<ClubSchool["crew"]>;
function crewStops(c: Crew) {
  const stops = [{ members: c.minMembersToOpen, percent: c.minMembersToOpen * c.percentPerMember, gem: false }];
  for (const m of c.milestones) if (m > c.minMembersToOpen) stops.push({ members: m, percent: m * c.percentPerMember, gem: true });
  return stops;
}
export function crewQuests(c: Crew, open: boolean): Quest[] {
  const me = c.members.find((m) => m.me);
  const mine = me ? seatState(me) : "WAITING";
  const counted = c.members.filter((m) => seatState(m) === "COUNTS").length;
  const taken = c.seatsTaken ?? c.members.filter((m) => seatState(m) !== "RENEW").length;
  const top = c.milestones.length ? Math.max(...c.milestones) : c.maxMembers;
  const nextGem = c.milestones.find((m) => m > counted);
  return sequence([
    { id: "join", title: c.isFounder ? "أسست الجروب" : "دخلت الجروب", done: true },
    { id: "friend", title: "هات صاحب واحد على الأقل", detail: `الخصم بيبدأ من ${ar(c.minMembersToOpen)} في الجروب`, reward: "ابعت اللينك", done: taken >= c.minMembersToOpen },
    { id: "card", title: mine === "RENEW" ? "ورّي كارنيه السنة دي للكاشير" : mine === "IDLE" ? "زورنا عشان ترجع تتحسب" : "ورّي كارنيه الجامعة للكاشير", reward: "+1%", done: mine === "COUNTS" },
    { id: "open", title: open ? "الخصم اشتغل للجروب" : "الخصم يشتغل", detail: open ? undefined : `لما ${ar(c.minMembersToOpen)} يتحسبوا`, done: open },
    nextGem
      ? { id: "gem", title: `وصّلوا ${ar(nextGem)} محسوبين`, detail: `خصمكم يبقى ${ar(nextGem * c.percentPerMember)}% وكل واحد ياخد جوهرة`, reward: "+جوهرة", done: false }
      : { id: "gem", title: `وصلتوا ${ar(top)}: أعلى خصم`, reward: "+جوهرة", done: counted >= top },
  ]);
}

/** Gold or teal back button and the link to the other page, at the top of both pages. */
function TopBar({ kind, nav }: { kind: StudentKind; nav: (to: StudentPlace) => void }) {
  const t = THEME[kind];
  const other = kind === "SCHOOL" ? { to: "crew" as const, label: "جروبات الجامعة", Icon: Users } : { to: "school" as const, label: "المدارس", Icon: School };
  return <div className="flex items-center justify-between gap-2" dir="rtl">
    <button type="button" onClick={() => nav("home")} data-testid="club-student-back"
      className={"inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-bold text-[#fff6ea] " + t.panel}>
      <ArrowRight size={16} aria-hidden="true" />CUT CLUB</button>
    <button type="button" onClick={() => nav(other.to)} data-testid="club-student-switch"
      className={"inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-bold " + t.soft}>
      <other.Icon size={15} aria-hidden="true" />{other.label}<ArrowLeft size={14} aria-hidden="true" /></button>
  </div>;
}

/** The first look for a student who isn't in one yet: what it is, the top discount, and the level road. */
function Hero({ kind }: { kind: StudentKind }) {
  const t = THEME[kind];
  const crew = kind === "UNIVERSITY";
  return <section className={"relative overflow-hidden rounded-[28px] border p-5 " + t.box} data-testid="club-student-hero">
    <span aria-hidden="true" className="pointer-events-none absolute -top-20 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full opacity-25 blur-3xl" style={{ background: crew ? "#5ee6d6" : "#f5c451" }} />
    <div className="relative flex items-center gap-3">
      <span className={"grid h-14 w-14 shrink-0 place-items-center rounded-2xl " + t.chip}>{crew ? <Users size={26} aria-hidden="true" /> : <GraduationCap size={26} aria-hidden="true" />}</span>
      <div className="min-w-0 flex-1">
        <h1 className="text-[22px] font-black leading-8">{crew ? "جروبات الجامعة" : "مدارس CUT CLUB"}</h1>
        <p className={"text-[14px] leading-6 " + t.soft}>{crew ? "أسس جروب صحاب، وكل صاحب يتحسب يزوّد 1% لكلكم" : "المدرسة كلها بتاخد خصم، وبيكبر مع كل زميل"}</p>
      </div>
      <span className={"shrink-0 rounded-2xl px-3 py-2 text-center " + t.primary}><span className="block text-[11.5px] font-bold">لحد</span><span className="block text-[24px] font-black leading-7">{crew ? "20%" : "40%"}</span></span>
    </div>
  </section>;
}

function Loading({ kind }: { kind: StudentKind }) {
  return <div role="status" className={"space-y-3 " + (kind === "UNIVERSITY" ? "text-[#c2d0ea]" : "text-[#e6d2c2]")} data-testid="club-student-loading">
    {[120, 170, 220].map((h) => <div key={h} className="animate-pulse rounded-[28px] bg-white/[.06]" style={{ height: h }} />)}
    <span className="sr-only">جاري التحميل…</span>
  </div>;
}

export default function StudentArena({ kind, go }: { kind: StudentKind; go?: (to: StudentPlace) => void }) {
  const st = useStudent();
  const { seen, mark } = useStorySeen();
  const [story, setStory] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<ClubSchoolSearch>([]);
  const [copied, setCopied] = useState(false);
  const nav = (to: StudentPlace) => {
    if (go) go(to);
    else if (typeof window !== "undefined") window.location.href = to === "home" ? "/club" : "/club/" + to;
  };
  const { data, status, busy, error, demo, invite } = st;
  const t = THEME[kind];
  const s = data?.school ?? null;
  const lvl = useLevelUp(s && s.kind === kind ? `${s.kind}-${s.id}` : null, s?.level.percent ?? 0, !!s?.level.open);

  useEffect(() => {
    if (kind !== "SCHOOL" || demo || !data || data.status !== "NONE" || q.trim().length < 2) { setFound([]); return; }
    const c = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/club/schools?kind=SCHOOL&q=${encodeURIComponent(q.trim())}`, { credentials: "same-origin", cache: "no-store", signal: c.signal })
        .then((r) => r.json()).then((b) => { if (b?.ok) setFound(b.schools); }).catch(() => undefined);
    }, 300);
    return () => { clearTimeout(timer); c.abort(); };
  }, [q, data, demo, kind]);

  const openStory = () => { setStory(true); mark(kind); };
  const ring = <StoryRing kind={kind} seen={seen[kind]} onOpen={openStory} />;
  const overlay = story && <StoryOverlay onClose={() => setStory(false)} src={STORY[kind]} title={STORY_TITLE[kind]} />;
  const errorLine = error && <p role="alert" className="rounded-2xl bg-[#3a1420] p-3 text-[14px] text-[#ffd9d4]">{error}</p>;
  const page = (testId: string, label: string, children: React.ReactNode) =>
    <div dir="rtl" lang="ar" className="space-y-4" data-testid={testId} data-student-kind={kind} aria-label={label}>
      <TopBar kind={kind} nav={nav} />
      {children}
      {overlay}
    </div>;

  if (status === "loading") return page("club-student-page", "تحميل", <Loading kind={kind} />);
  if (status === "hidden" || !data) return page("club-student-off", "مش متاح", <section className={"rounded-[28px] border p-5 text-center " + t.box}>
    <p className="text-[18px] font-black">{kind === "UNIVERSITY" ? "جروبات الجامعة مش متاحة دلوقتي" : "المدارس مش متاحة دلوقتي"}</p>
    <p className={"mt-1 text-[14px] " + t.soft}>كوينزك ومكافآتك شغالة زي ما هي.</p>
    <button type="button" onClick={() => nav("home")} className={"mt-4 h-14 w-full rounded-2xl text-[17px] font-black " + t.primary}>ارجع لـ CUT CLUB</button>
  </section>);

  // ---------- in the other one: one button to go there ----------
  if (s && s.kind !== kind) {
    const other = THEME[s.kind];
    const crewName = data.crew?.crewName ?? s.name;
    return page("club-student-elsewhere", "إنت في مكان تاني", <section className={"rounded-[28px] border p-5 " + other.box}>
      <p className={"text-[13px] font-black " + other.accentText}>{s.kind === "UNIVERSITY" ? "إنت في جروب جامعة" : "إنت في مدرسة"}</p>
      <h1 className="mt-1 text-[21px] font-black leading-8">{s.kind === "UNIVERSITY" ? `«${crewName}»` : s.name}</h1>
      <p className={"mt-1 text-[14px] leading-6 " + other.soft}>{s.kind === "UNIVERSITY" ? "الخصم بيتحسب من جروبك، فمش محتاج مدرسة كمان." : "الخصم بيتحسب من مدرستك. الجروبات للجامعات بس."}</p>
      <button type="button" onClick={() => nav(s.kind === "UNIVERSITY" ? "crew" : "school")} data-testid="club-student-go-mine"
        className={"mt-4 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-black active:translate-y-[4px] " + other.primary}>
        {s.kind === "UNIVERSITY" ? "روح لجروبك" : "روح لمدرستك"}<ArrowLeft size={18} aria-hidden="true" /></button>
    </section>);
  }

  // ---------- university crew ----------
  if (kind === "UNIVERSITY") {
    const lockedElsewhere = data.status === "VERIFIED" && !!s && data.crew?.code !== invite?.code;
    const inviteCard = invite && <CrewInvite code={invite.code} preview={invite.preview} busy={busy} lockedElsewhere={lockedElsewhere} moving={!!s}
      onJoin={() => void st.acceptInvite()} onDismiss={st.dropInvite} />;

    if (!s || !data.crew) {
      const stops = road(crewStops({ minMembersToOpen: 2, percentPerMember: 1, milestones: [5, 10, 15, 20] } as Crew), 0);
      return page("club-school-join", "جروب الجامعة", <>
        <Hero kind="UNIVERSITY" />
        {inviteCard}
        {ring}
        <section className={"rounded-[28px] border p-4 " + t.box}>
          <CrewJoin busy={busy} error={error}
            onCreate={(crewName, university) => void st.call("POST", { action: "create", crewName, university }, "/api/club/crew")}
            onJoin={(code) => void st.call("POST", { action: "join", code }, "/api/club/crew")} />
        </section>
        <LevelRoad kind="UNIVERSITY" nodes={stops} unit="محسوبين" title="طريق الجروب لحد 20%" />
      </>);
    }

    const c = data.crew;
    const l = s.level;
    const counted = c.members.filter((m) => seatState(m) === "COUNTS").length;
    const stops = crewStops(c);
    const nextStop = stops.find((x) => x.members > counted) ?? null;
    const prevStop = [...stops].reverse().find((x) => x.members <= counted)?.members ?? 0;
    const share = async () => { if (await shareCrew(c)) setCopied(true); };
    const step = crewNextStep(c, l.percent, l.open, () => void share());
    const me = c.members.find((m) => m.me);
    const reward = me && seatState(me) !== "COUNTS" ? "+1% للجروب" : step.action.onClick ? "+1% لكل صاحب" : undefined;
    const xpLine = !l.open ? `الخصم بيبدأ لما ${ar(c.minMembersToOpen)} يتحسبوا. محسوب دلوقتي ${ar(counted)}.`
      : nextStop ? `فاضل ${ar(nextStop.members - counted)} وتوصلوا ${ar(nextStop.percent)}%${nextStop.gem ? "، وكل واحد ياخد جوهرة" : ""}.` : "الجروب وصل لأعلى خصم.";
    return page("club-school", `جروب ${c.crewName}`, <>
      {inviteCard}
      <Hud kind="UNIVERSITY" tag="جروب جامعة" title={c.crewName} sub={c.university ? <><GraduationCap size={13} className="inline" aria-hidden="true" /> {c.university}</> : undefined}
        level={l.level} percent={l.percent} open={l.open} xpLine={xpLine}
        xp={nextStop ? { value: counted - prevStop, max: nextStop.members - prevStop, label: "التقدم للمستوى الجاي" } : { value: 1, max: 1, label: "أعلى مستوى" }} />
      <NextStep kind="UNIVERSITY" label={MISSION} reward={reward} title={step.title} body={step.body} action={step.action} secondary={step.secondary} />
      {copied && <p className="text-center text-[13.5px] font-bold text-[#a8fff3]">اتنسخ اللينك، ابعته لصحابك</p>}
      {errorLine}
      <section className={"rounded-[28px] border p-4 " + t.box}>
        <CrewBoard game crew={c} percent={l.percent} open={l.open} busy={busy} demo={demo}
          onRemove={(memberId) => void st.call("DELETE", { memberId }, "/api/club/crew")} />
      </section>
      <QuestLog kind="UNIVERSITY" quests={crewQuests(c, l.open)} />
      <LevelRoad kind="UNIVERSITY" nodes={road(stops, counted)} unit="محسوبين" title="طريق الجروب" />
      {data.status === "VERIFIED" && <div className={"rounded-[24px] border px-4 pb-4 " + t.line + " " + t.panel}><Perks kind="UNIVERSITY" data={data} /></div>}
      <Podium kind="UNIVERSITY" board={data.board} title="ترتيب الجروبات" />
      {ring}
      {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void st.leave()} className={"h-11 w-full text-[14px] underline underline-offset-4 " + t.soft}>
        دخلت جروب غلط؟ اخرج منه</button>}
      <LevelUp kind="UNIVERSITY" shown={lvl.shown} onClose={lvl.close} line="صاحب جديد اتحسب. كمّلوا عشان الجوهرة الجاية." />
    </>);
  }

  // ---------- school ----------
  if (!s) {
    const exact = found.some((f) => f.name.trim() === q.trim());
    const stops = road(SCHOOL_LEVELS.map(([members, percent]) => ({ members, percent, gem: true })), 0);
    return page("club-school-join", "مدرستك", <>
      <Hero kind="SCHOOL" />
      {invite && <button type="button" onClick={() => nav("crew")} data-testid="club-student-invite-banner"
        className={"flex w-full items-center gap-3 rounded-[24px] border-2 border-[#5ee6d6]/60 p-4 text-start " + THEME.UNIVERSITY.box}>
        <Sparkles size={20} className="shrink-0 text-[#5ee6d6]" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-[15px] font-black">{invite.preview.founder ? `${invite.preview.founder} عازمك على جروب «${invite.preview.crewName}»` : `دعوة لجروب «${invite.preview.crewName}»`}</span>
        <ArrowLeft size={18} className="shrink-0 text-[#a8fff3]" aria-hidden="true" /></button>}
      {ring}
      <section className={"rounded-[28px] border p-4 " + t.box}>
        <h2 className="flex items-center gap-2 text-[19px] font-black"><School size={20} className={t.accentIcon} aria-hidden="true" />اكتب اسم مدرستك</h2>
        <p className={"mt-1 text-[14px] leading-6 " + t.soft}>دوّر عليها واضغط «انضم». مش لاقيها؟ ضيفها في ثانية.</p>
        <label className="mt-3 flex h-14 items-center gap-2 rounded-2xl border-2 border-white/15 bg-black/30 px-3 focus-within:border-[#f5c451]">
          <Search size={18} className={t.soft} aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder="مثلًا: مدرسة النصر" aria-label="اسم المدرسة"
            className="h-full flex-1 bg-transparent text-[16px] text-[#fff6ea] placeholder:text-[#bfa99a] outline-none" data-testid="club-school-search" />
        </label>
        {found.length > 0 && <ul className="mt-2 space-y-2">{found.map((f) => <li key={f.id}>
          <button type="button" disabled={busy} onClick={() => void st.call("POST", { schoolId: f.id }, "/api/club/school")} data-testid="club-school-pick"
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 text-right hover:border-[#f5c451]/60">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/8 text-[#f5c451]"><School size={17} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{f.name}</span>
              <span className={"block text-[12.5px] " + t.soft}>{ar(f.activeMembers)} طالب{f.open ? ` · خصم ${ar(f.percent)}%` : " · لسه بيتملى"}</span></span>
            <span className={"rounded-full px-3 py-1.5 text-[13.5px] font-black " + t.chip}>انضم</span>
          </button></li>)}</ul>}
        {q.trim().length >= 3 && !exact && <button type="button" disabled={busy}
          onClick={() => void st.call("POST", { name: q.trim(), kind: "SCHOOL" }, "/api/club/school")} data-testid="club-school-add"
          className="mt-2 h-14 w-full rounded-2xl border-2 border-dashed border-[#f5c451]/70 text-[15.5px] font-black text-[#ffe7c4]">
          مش لاقيها؟ ضيف «{q.trim()}»</button>}
        {error && <div className="mt-3">{errorLine}</div>}
        <Steps at={1} kind="SCHOOL" />
      </section>
      <LevelRoad kind="SCHOOL" nodes={stops} unit="طالب" title="طريق المدرسة لحد 40%" />
    </>);
  }

  const l = s.level;
  const shareSchool = async () => {
    const text = `انا في ${s.name} على CUT CLUB. كل ما نبقى أكتر الخصم بيكبر لينا كلنا. سجّل في CUT CLUB واختار نفس المدرسة: https://cutsaloon.com/club/school`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopied(true); } } catch { /* closed */ }
  };
  const step = schoolNextStep(data, () => void shareSchool());
  const prev = [...SCHOOL_LEVELS].reverse().find(([, p]) => p === l.percent)?.[0] ?? 0;
  const xpLine = l.next
    ? (l.open ? `فاضل ${ar(l.next.membersNeeded)} طالب ومدرستك توصل ${ar(l.next.percent)}%، وكل واحد نشط ياخد جوهرة.`
      : `فاضل ${ar(l.next.membersNeeded)} طالب ويفتح خصم ${ar(l.next.percent)}% لمدرستك.`)
    : "مدرستك وصلت لأعلى خصم.";
  const reward = !l.open ? "يفتح الخصم" : l.next ? `${ar(l.next.percent)}% الجاية` : undefined;
  return page("club-school", `مدرسة ${s.name}`, <>
    {invite && <button type="button" onClick={() => nav("crew")} data-testid="club-student-invite-banner"
      className={"flex w-full items-center gap-3 rounded-[24px] border-2 border-[#5ee6d6]/60 p-4 text-start " + THEME.UNIVERSITY.box}>
      <Sparkles size={20} className="shrink-0 text-[#5ee6d6]" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-[15px] font-black">دعوة لجروب «{invite.preview.crewName}»</span>
      <ArrowLeft size={18} className="shrink-0 text-[#a8fff3]" aria-hidden="true" /></button>}
    <Hud kind="SCHOOL" tag="مدرسة" title={s.name} level={l.level} percent={l.percent} open={l.open} xpLine={xpLine}
      xp={l.next ? { value: Math.max(0, l.activeMembers - prev), max: Math.max(1, l.next.members - prev), label: "التقدم للمستوى الجاي" } : { value: 1, max: 1, label: "أعلى مستوى" }} />
    <NextStep kind="SCHOOL" label={MISSION} reward={reward} title={step.title} body={step.body} action={step.action} secondary={step.secondary} />
    {copied && <p className="text-center text-[13.5px] font-bold text-[#ffe7c4]">اتنسخ، ابعته لزمايلك</p>}
    {errorLine}
    <section className={"rounded-[28px] border p-4 " + t.box}>
      <Stadium active={l.activeMembers} nextAt={l.next?.members ?? null} me={data.status === "VERIFIED"} />
      <p className={"-mt-1 text-center text-[14px] " + t.soft}><span className="text-[30px] font-black leading-9 text-[#fff6ea]">{ar(l.activeMembers)}</span> طالب نشط في المدرّج</p>
      {data.seats.length > 0 && <ul className="mt-3 flex flex-wrap justify-center gap-1.5">{data.seats.slice(0, 12).map((n, i) =>
        <li key={i} className="rounded-full border border-[#f5c451]/30 bg-[#f5c451]/8 px-2.5 py-0.5 text-[13px]">{n}</li>)}
        {data.seats.length > 12 && <li className={"rounded-full bg-white/8 px-2.5 py-0.5 text-[13px] " + t.soft}>+{ar(data.seats.length - 12)}</li>}</ul>}
      {data.status === "PENDING" && <div data-testid="club-school-pending"><Steps at={2} kind="SCHOOL" /></div>}
    </section>
    <QuestLog kind="SCHOOL" quests={schoolQuests(data)} />
    <LevelRoad kind="SCHOOL" nodes={schoolRoad(l)} unit="طالب" title="طريق المدرسة" />
    {data.status === "VERIFIED" && <div className={"rounded-[24px] border px-4 pb-4 " + t.line + " " + t.panel}><Perks kind="SCHOOL" data={data} /></div>}
    <Podium kind="SCHOOL" board={data.board} title="ترتيب المدارس" />
    {ring}
    {data.status === "PENDING" && <button type="button" disabled={busy} onClick={() => void st.leave()} className={"h-11 w-full text-[14px] underline underline-offset-4 " + t.soft}>
      اخترت غلط؟ غيّر المدرسة</button>}
    <LevelUp kind="SCHOOL" shown={lvl.shown} onClose={lvl.close} line="زمايلك زادوا. كمّلوا عشان المستوى الجاي." />
  </>);
}
