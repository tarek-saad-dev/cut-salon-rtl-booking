"use client";
import {useClubLanguage,pickClubText,type ClubLanguage} from "./clubLanguage";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Crown, Gem, GraduationCap, Hourglass, KeyRound, Moon, Plus, RefreshCw, Share2, Sparkles, UserMinus, Users } from "lucide-react";
import type { ClubCrewPreview, ClubSchool } from "@/lib/club/clubSchool";
import { NextStep, THEME } from "./studentTheme";

const count = (lang:ClubLanguage,n:number) => n.toLocaleString(lang==="en"?"en-US":"ar-EG");
const T = THEME.UNIVERSITY;
type Crew = NonNullable<ClubSchool["crew"]>;
type Member = Crew["members"][number];
export type SeatState = "COUNTS" | "IDLE" | "WAITING" | "RENEW";
/** Older cashier answers carry only `checked`; treat those as counting or waiting. */
export const seatState = (m: Pick<Member, "checked"> & { state?: SeatState }): SeatState => m.state ?? (m.checked ? "COUNTS" : "WAITING");
type Seat = { name: string; state: SeatState; founder: boolean; me: boolean };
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
const SEAT_FILL: Record<SeatState, string> = { COUNTS: "#5ee6d6", IDLE: "#2c3b5c", WAITING: "#13203a", RENEW: "#13203a" };

/**
 * The crew circle: every seat around the teal coin is a friend. Teal seats count, violet is you,
 * dashed seats wait for the card, empty seats each promise +1%. New seats since the last visit pop and ring.
 */
export function CrewCircle({ seats, maxMembers, percent, maxPercent, percentPerMember, fresh = 0, size = "lg", label }: {
  seats: readonly Seat[]; maxMembers: number; percent: number; maxPercent: number; percentPerMember: number;
  fresh?: number; size?: "lg" | "sm"; label?: string;
}) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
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
    aria-label={label ?? tx(`${ar(seats.length)} من ${ar(n)} في الجروب، وخصم الجروب ${ar(percent)}%`,`${ar(seats.length)} of ${ar(n)} in the crew, crew discount ${ar(percent)}%`)}
    className={"mx-auto block " + (size === "lg" ? "w-full max-w-[19rem]" : "w-44")}>
    <defs>
      <radialGradient id="crew-coin" cx="40%" cy="35%" r="75%"><stop offset="0%" stopColor="#d9fffa" /><stop offset="55%" stopColor="#5ee6d6" /><stop offset="100%" stopColor="#1d8f84" /></radialGradient>
      <filter id="crew-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" /></filter>
    </defs>
    <circle cx="160" cy="160" r="146" fill="none" stroke="#8b8cff" strokeOpacity=".25" strokeWidth="1.2" strokeDasharray="3 7"
      className="origin-center [transform-box:view-box] motion-safe:animate-[spin_40s_linear_infinite]" />
    <circle cx="160" cy="160" r="84" fill="none" stroke="#ffffff" strokeOpacity=".08" strokeWidth="9" />
    <circle cx="160" cy="160" r="84" fill="none" stroke="#5ee6d6" strokeWidth="9" strokeLinecap="round"
      strokeDasharray={`${(arc * filled).toFixed(1)} ${arc.toFixed(1)}`} transform="rotate(-90 160 160)"
      className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-1000" />
    <g className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-bump_900ms_ease-out_1]">
      <circle cx="160" cy="160" r="64" fill="url(#crew-coin)" />
      <circle cx="160" cy="160" r="56" fill="none" stroke="#04221f" strokeOpacity=".25" strokeWidth="1.5" />
      <text x="160" y="164" textAnchor="middle" fontSize="38" fontWeight="900" fill="#04221f" data-testid="club-crew-coin">{ar(shown)}%</text>
      <text x="160" y="188" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0b3b36">{tx("خصم الجروب","Crew discount")}</text>
    </g>
    {pos.map((p, i) => {
      const s = seats[i];
      if (!s) return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
        <circle r="16" fill="#0b1428" stroke="#c2d0ea" strokeOpacity=".35" strokeDasharray="3 3" />
        <text y="4.5" textAnchor="middle" direction="ltr" fontSize="11" fontWeight="800" fill="#c2d0ea">+{percentPerMember}%</text>
      </g>;
      const lit = s.state === "COUNTS";
      const fill = s.me && lit ? "#b3a8ff" : SEAT_FILL[s.state];
      const dashed = s.state === "WAITING" || s.state === "RENEW";
      const ink = lit ? "#04221f" : "#eef6ff";
      return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
        <g className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-pop_520ms_cubic-bezier(.3,1.6,.5,1)_both]" style={{ animationDelay: `${Math.min(i, 24) * 45}ms` }}>
          {lit && <circle r="19" fill={fill} opacity=".45" filter="url(#crew-glow)" />}
          {i >= firstFresh && <circle r="18" fill="none" stroke="#a8fff3" strokeWidth="2" className="origin-center [transform-box:fill-box] motion-safe:animate-[crew-ring_1.4s_ease-out_3]" />}
          <circle r="17" fill={fill} stroke={s.me ? "#b3a8ff" : lit ? "#0b3b36" : "#5ee6d6"} strokeWidth={s.me ? 2.4 : 1.4} strokeDasharray={dashed ? "4 2.5" : undefined} />
          <text y="5.5" textAnchor="middle" fontSize="15" fontWeight="900" fill={s.me && lit ? "#1c1450" : ink}>{initial(s.name)}</text>
          {s.founder && <path d="M-8 -26 L-5 -19 L0 -25 L5 -19 L8 -26 L7 -16 L-7 -16 Z" fill="#ffe08a" stroke="#7a4e0e" strokeWidth=".8" />}
          {!lit && <circle cx="12" cy="12" r="5.5" fill={s.state === "IDLE" ? "#8b8cff" : "#ffb38a"} stroke="#0a1124" strokeWidth="1.5" />}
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
  CREW_FULL: "الجروب ده كامل. أسس جروب جديد لصحابك.",
  CHANGE_AT_CASHIER: "كارنيهك متأكد على جروب أو مدرسة تانية. عشان تنقل، قول للكاشير في زيارتك الجاية.",
  SESSION_REQUIRED: "سجّل دخول الأول.",
};
const MESSAGE_EN:Record<string,string>={"CREW_NAME_INVALID":"Enter a crew name (2–40 characters) and university.","TOO_MANY_CREWS":"You've created two crews this month. Join a friend's crew using their code.","CREW_CODE_INVALID":"The code has 6 letters or numbers, as shown in the link.","CREW_NOT_FOUND":"No crew found for this code. Check it with your friend.","CREW_FULL":"This crew is full. Create a new crew for friends.","CHANGE_AT_CASHIER":"Your student ID is verified for another crew or school. Ask the cashier on your next visit to switch.","SESSION_REQUIRED":"Sign in first."};
export const crewMessage = (code?: string, lang: ClubLanguage = "ar") => {
  const messages = lang === "en" ? MESSAGE_EN : MESSAGE;
  const message = typeof code === "string" && Object.prototype.hasOwnProperty.call(messages, code) ? messages[code] : undefined;
  return typeof message === "string" ? message : lang === "en" ? "Could not complete this right now. Try again." : "مقدرناش نكمل دلوقتي. جرّب تاني.";
};

const field = "h-14 w-full rounded-2xl border-2 border-[#9fb3d9]/25 bg-[#0a1226] px-4 text-[16px] text-[#eef6ff] placeholder:text-[#93a3c4] outline-none focus:border-[#5ee6d6]";
const big = "inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-black disabled:opacity-45 active:translate-y-[4px] " + T.primary;

/** No crew yet: pick one road (found a crew, or join with a code), then one short form with one button. */
export function CrewJoin({ busy, onCreate, onJoin, error }: {
  busy: boolean; error: string;
  onCreate: (crewName: string, university: string) => void; onJoin: (code: string) => void;
}) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const [mode, setMode] = useState<"pick" | "create" | "code">("pick");
  const [crewName, setCrewName] = useState("");
  const [uni, setUni] = useState("");
  const [code, setCode] = useState("");
  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const demo: Seat[] = [{ name: tx("إنت","You"), state: "COUNTS", founder: true, me: true }, { name: "عمر", state: "COUNTS", founder: false, me: false }, { name: "يوسف", state: "WAITING", founder: false, me: false }];
  return <div className="mt-4" data-testid="club-crew-join">
    {mode === "pick" && <>
      <div className={"rounded-3xl p-4 text-center " + T.panel}>
        <CrewCircle seats={demo} maxMembers={20} percent={2} maxPercent={20} percentPerMember={1} size="sm" label={tx("مثال: جروب فيه 3، والخصم بيكبر مع كل واحد","Example: a crew of 3, with the discount growing for every member")} />
        <ol className={"mt-3 space-y-1.5 text-start text-[14.5px] leading-6 " + T.soft}>
          <li className="flex gap-2"><b className={T.accentText}>{tx("١","1")}</b>{tx("إنت تأسس الجروب أو تدخل بكود صاحبك.","Create a crew or join with a friend's code.")}</li>
          <li className="flex gap-2"><b className={T.accentText}>{tx("٢","2")}</b>{tx("كل واحد يوري كارنيه الجامعة للكاشير مرة واحدة.","Each member shows their university ID to the cashier once.")}</li>
          <li className="flex gap-2"><b className={T.accentText}>{tx("٣","3")}</b><span>{tx("كل واحد اتأكد بيزوّد","Each verified member adds")} <b className="text-[#eef6ff]">1%</b> {tx("للجروب كله، لحد","for the whole crew, up to")} <b className="text-[#eef6ff]">20%</b>.</span></li>
        </ol>
      </div>
      <p className="mt-4 text-[15px] font-black">{tx("عايز تعمل إيه؟","What would you like to do?")}</p>
      <div className="mt-2 space-y-2">
        <button type="button" onClick={() => setMode("create")} data-testid="club-crew-mode-create" className={big}><Plus size={19} aria-hidden="true" />{tx("أسس جروب لصحابي","Create a crew for friends")}</button>
        <button type="button" onClick={() => setMode("code")} data-testid="club-crew-mode-code"
          className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#5ee6d6]/70 text-[17px] font-black text-[#a8fff3]">
          <KeyRound size={19} aria-hidden="true" />{tx("صاحبي بعتلي كود","My friend sent me a code")}</button>
      </div>
    </>}
    {mode === "create" && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onCreate(crewName.trim(), uni.trim()); }}>
      <p className="text-[15px] font-black">{tx("أسس جروبك","Create your crew")}</p>
      <label className="block"><span className={"mb-1 block text-[13.5px] font-bold " + T.soft}>{tx("اسم الجروب","Crew name")}</span>
        <input className={field} value={crewName} onChange={(e) => setCrewName(e.target.value)} maxLength={40} placeholder={tx("مثلًا: شلة هندسة","For example: Engineering crew")} data-testid="club-crew-name" /></label>
      <label className="block"><span className={"mb-1 block text-[13.5px] font-bold " + T.soft}>{tx("جامعتك أو كليتك","Your university or faculty")}</span>
        <input className={field} value={uni} onChange={(e) => setUni(e.target.value)} maxLength={70} placeholder={tx("مثلًا: هندسة طنطا","For example: Tanta Engineering")} data-testid="club-crew-university" /></label>
      <button type="submit" disabled={busy || crewName.trim().length < 2 || uni.trim().length < 3} data-testid="club-crew-create" className={big}>{tx("أسس الجروب وخد اللينك","Create crew and get the link")}</button>
      <button type="button" onClick={() => setMode("pick")} className={"h-10 w-full text-[14px] font-bold underline underline-offset-4 " + T.soft}>{tx("رجوع","Back")}</button>
    </form>}
    {mode === "code" && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onJoin(cleanCode); }}>
      <p className="text-[15px] font-black">{tx("اكتب كود الجروب اللي صاحبك بعته","Enter the crew code your friend sent")}</p>
      <input className={field + " text-center text-[22px] font-black tracking-[.4em] [direction:ltr]"} value={cleanCode} onChange={(e) => setCode(e.target.value)}
        inputMode="text" autoCapitalize="characters" autoComplete="off" placeholder="ABC234" aria-label={tx("كود الجروب","Crew code")} data-testid="club-crew-code" />
      <p className={"text-[13px] " + T.soft}>{cleanCode.length}/6 · {tx("الكود موجود في آخر اللينك اللي صاحبك بعته","The code is at the end of your friend’s invite link")}</p>
      <button type="submit" disabled={busy || cleanCode.length !== 6} data-testid="club-crew-enter" className={big}>{tx("ادخل الجروب","Join crew")}</button>
      <button type="button" onClick={() => setMode("pick")} className={"h-10 w-full text-[14px] font-bold underline underline-offset-4 " + T.soft}>{tx("رجوع","Back")}</button>
    </form>}
    {error && <p role="alert" className="mt-3 rounded-2xl bg-[#3a1420] p-3 text-[14px] text-[#ffd9d4]">{error}</p>}
  </div>;
}

/** A friend's invite: who asked, how full the crew is, and the one thing to press. */
export function CrewInvite({ code, preview, busy, onJoin, onDismiss, lockedElsewhere, moving }: {
  code: string; preview: ClubCrewPreview | null; busy: boolean; onJoin: () => void; onDismiss: () => void;
  /** The member's card is checked on another school or crew: only the cashier can move them. */
  lockedElsewhere: boolean; moving: boolean;
}) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  if (!preview) return null;
  const ghost: Seat[] = Array.from({ length: preview.seatsTaken }, (_, i) => ({ name: i === 0 ? preview.founder || "؟" : "✓", state: "COUNTS", founder: i === 0, me: false }));
  return <div className={"mt-4 rounded-3xl border-2 border-[#5ee6d6]/70 p-4 " + T.box} data-testid="club-crew-invite">
    <p className={"flex items-center gap-2 text-[13px] font-black " + T.accentText}><Sparkles size={15} aria-hidden="true" />{tx("دعوة لجروب جامعة","University crew invite")}</p>
    <h3 className="mt-1 text-[20px] font-black leading-8">{preview.founder ? tx(`${preview.founder} عازمك على «${preview.crewName}»`,`${preview.founder} invited you to “${preview.crewName}”`) : tx(`دعوة لـ«${preview.crewName}»`,`Invite to “${preview.crewName}”`)}</h3>
    {preview.university && <p className={"flex items-center gap-1 text-[14px] " + T.soft}><GraduationCap size={14} aria-hidden="true" />{preview.university}</p>}
    <CrewCircle seats={ghost} maxMembers={preview.maxMembers} percent={preview.percent} maxPercent={preview.maxPercent} percentPerMember={1} size="sm" />
    <p className={"text-center text-[14.5px] " + T.soft}><b className="text-[#eef6ff]">{tx(`${ar(preview.seatsTaken)} من ${ar(preview.maxMembers)}`,`${ar(preview.seatsTaken)} of ${ar(preview.maxMembers)}`)}</b> {tx("في الجروب · لما تدخل وتوري كارنيهك، الخصم يزيد 1%","in the crew · Join and verify your ID to add 1%")}</p>
    {preview.full
      ? <p className="mt-3 rounded-2xl bg-black/30 p-3 text-center text-[14.5px] text-[#ffd9d4]">{tx("الجروب ده كامل. تقدر تأسس جروب لصحابك من تحت.","This crew is full. You can create your own crew below.")}</p>
      : lockedElsewhere
        ? <p className="mt-3 rounded-2xl bg-black/30 p-3 text-center text-[14.5px] text-[#ffe7c4]" data-testid="club-crew-invite-locked">{tx("كارنيهك متأكد على مدرسة أو جروب تاني. عشان تنقل للجروب ده، قول للكاشير في زيارتك الجاية.","Your ID is verified for another school or crew. Ask the cashier on your next visit to switch to this crew.")}</p>
        : <button type="button" disabled={busy} onClick={onJoin} data-testid="club-crew-accept" className={"mt-3 " + big}>{moving ? tx("سيب جروبك وادخل ده","Leave your crew and join this one") : tx("ادخل الجروب","Join crew")}</button>}
    <button type="button" onClick={onDismiss} className={"mt-1 h-10 w-full text-[14px] font-bold underline underline-offset-4 " + T.soft}>{tx("مش دلوقتي","Not now")}</button>
    <span className="sr-only">{tx("الكود","Code")} {code}</span>
  </div>;
}

const STATE_TEXT: Record<SeatState, { text: string; cls: string; Icon: typeof Check }> = {
  COUNTS: { text: "محسوب ✓", cls: "text-[#a8fff3]", Icon: Check },
  IDLE: { text: "مش محسوب لحد ما يزور", cls: "text-[#c9c4ff]", Icon: Moon },
  WAITING: { text: "مستني الكارنيه", cls: "text-[#ffcfb5]", Icon: Hourglass },
  RENEW: { text: "محتاج كارنيه السنة دي", cls: "text-[#ffcfb5]", Icon: RefreshCw },
};

/** What the member should do now, from their own seat and the crew's state. */
export function crewNextStep(crew: Crew, percent: number, open: boolean, share: () => void,lang:ClubLanguage="ar") {
  const tx=(a:string,b:string)=>pickClubText(lang,a,b);
  const ar=(n:number)=>count(lang,n);
  const me = crew.members.find((m) => m.me);
  const mine = me ? seatState(me) : "WAITING";
  const counted = crew.members.filter((m) => seatState(m) === "COUNTS").length;
  const taken = crew.seatsTaken ?? crew.members.filter((m) => seatState(m) !== "RENEW").length;
  const full = taken >= crew.maxMembers;
  const book = { label: tx("احجز زيارتك","Book your visit"), href: "/book", testId: "club-crew-book" };
  const invite = { label: tx("ابعت اللينك لصحابك","Send the link to your friends"), onClick: share, testId: "club-crew-share" };
  const needFriends = Math.max(0, crew.minMembersToOpen - taken);
  if (mine === "WAITING" && taken < crew.minMembersToOpen)
    return { title: tx("ابعت اللينك لصاحب واحد على الأقل","Send the link to at least one friend"), body: tx(`الخصم بيبدأ من ${ar(crew.minMembersToOpen)} في الجروب. وبعدها في زيارتك وري كارنيه الجامعة للكاشير.`,`Discount starts at ${ar(crew.minMembersToOpen)} crew members. On your visit, show your university ID to the cashier.`), action: invite };
  if (mine === "WAITING") return { title: tx("وري كارنيه الجامعة للكاشير","Show your university ID to the cashier"), body: tx("في زيارتك الجاية. ساعتها كرسيك ينوّر ويزوّد الجروب كله 1%.","On your next visit. Your seat will light up and add 1% for the whole crew."), action: book, secondary: full ? undefined : { label: tx("أو ابعت اللينك لصحاب تانيين","Or send the link to more friends"), onClick: share } };
  if (mine === "RENEW") return { title: tx("وري كارنيه السنة دي للكاشير","Show this year's ID to the cashier"), body: tx("تأكيد السنة اللي فاتت خلص. أول ما الكاشير يشوف الجديد، ترجع تتحسب.","Last year's verification expired. Once the cashier sees your new ID, you'll count again."), action: book };
  if (mine === "IDLE") return { title: tx("زورنا عشان ترجع تتحسب","Visit to count again"), body: tx("إنت متأكد، بس مفيش زيارة من فترة. أول زيارة ترجّعك تزوّد الجروب.","You're verified but haven't visited in a while. Your next visit counts again."), action: book };
  if (!open) return needFriends > 0
    ? { title: tx(`فاضل ${ar(needFriends)} صاحب ويبدأ الخصم`,`${ar(needFriends)} more friends to activate the discount`), body: tx("ابعتلهم اللينك، وأول ما الكاشير يشوف كارنيه واحد منهم الخصم يشتغل.","Send them the link. Once the cashier verifies one of their IDs, the discount activates."), action: invite }
    : { title: tx("صحابك لسه ما ورّوش الكارنيه","Your friends haven't shown their ID yet"), body: tx("أول ما واحد منهم يوري كارنيهه للكاشير، الخصم يشتغل لكلكم.","Once one friend shows their ID to the cashier, the discount activates for everyone."), action: { ...invite, label: tx("فكّرهم باللينك","Remind them with the link") } };
  if (full) return { title: tx(`خصمك ${ar(percent)}% جاهز`,`Your ${ar(percent)}% discount is ready`), body: tx("الجروب كامل. احجز واستخدم خصمك على الحلاقة أو الشعر والدقن.","The crew is full. Book and use your discount on haircut or hair and beard."), action: book };
  return { title: tx(`خصمك ${ar(percent)}% جاهز`,`Your ${ar(percent)}% discount is ready`), body: tx("استخدمه في زيارتك الجاية. وكل صاحب جديد يزوّد 1% لكلكم.","Use it on your next visit. Each new friend adds 1% for everyone."), action: book, secondary: { label: tx("ابعت اللينك لصاحب جديد","Send the link to a new friend"), onClick: share } };
}

/** The member's crew: next step, circle, milestones, invite, and every friend with their state. */
export function CrewBoard({ crew, percent, open, onRemove, busy, demo }: {
  crew: Crew; percent: number; open: boolean; busy: boolean; demo: boolean; onRemove: (memberId: number) => void;
}) {
  const {lang,t:tx}=useClubLanguage();
  const ar=(n:number)=>count(lang,n);
  const [copied, setCopied] = useState<"" | "code" | "link">("");
  const seen = useRef<number | null>(null);
  const [fresh, setFresh] = useState(0);
  const seats: Seat[] = crew.members.map((m) => ({ name: m.name, state: seatState(m), founder: m.founder, me: m.me }));
  const total = seats.length;
  const counted = seats.filter((m) => m.state === "COUNTS").length;
  const taken = crew.seatsTaken ?? seats.filter((m) => m.state !== "RENEW").length;
  const left = Math.max(0, crew.maxMembers - taken);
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

  const share = async () => {
    const text = tx(`انضم لجروبي «${crew.crewName}» على CUT CLUB. كل واحد فينا بيزوّد خصم الجروب 1% لحد ${ar(crew.maxMembers * crew.percentPerMember)}%: ${crewLink(crew.code)}`,`Join my crew “${crew.crewName}” on CUT CLUB. Each member adds 1% to the crew discount, up to ${ar(crew.maxMembers * crew.percentPerMember)}%: ${crewLink(crew.code)}`);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied("link"); }
    } catch { /* closed */ }
  };
  const copyCode = async () => { try { await navigator.clipboard.writeText(crew.code); setCopied("code"); } catch { /* blocked */ } };
  const step = crewNextStep(crew, percent, open, () => void share(),lang);

  return <div data-testid="club-crew">
    <NextStep kind="UNIVERSITY" title={step.title} body={step.body} action={step.action} secondary={step.secondary} />
    {copied === "link" && <p className="mt-2 text-center text-[13.5px] font-bold text-[#a8fff3]">{tx("اتنسخ اللينك، ابعته لصحابك","Link copied. Send it to your friends")}</p>}

    <div className="mt-4"><CrewCircle seats={seats} maxMembers={crew.maxMembers} percent={open ? percent : 0} maxPercent={crew.maxMembers * crew.percentPerMember}
      percentPerMember={crew.percentPerMember} fresh={fresh} /></div>
    <p className={"-mt-1 text-center text-[14px] " + T.soft}>
      <span className="text-[30px] font-black leading-9 text-[#eef6ff]">{ar(counted)}</span> {tx(`محسوبين من ${ar(crew.maxMembers)}`,`counting of ${ar(crew.maxMembers)}`)}
      {taken > counted && <span className="block text-[12.5px]">{tx(`و${ar(taken - counted)} مستنيين الكارنيه أو زيارة`,`And ${ar(taken - counted)} waiting for ID or a visit`)}</span>}</p>
    {fresh > 0 && <p className="mt-2 rounded-full bg-[#5ee6d6]/15 px-3 py-1.5 text-center text-[13.5px] font-bold text-[#a8fff3] motion-safe:animate-[crew-pop_520ms_ease-out_both]" data-testid="club-crew-fresh">
      {fresh === 1 ? tx("صاحب جديد دخل من آخر مرة!","A new friend joined since your last visit!") : tx(`${ar(fresh)} صحاب جداد دخلوا من آخر مرة!`,`${ar(fresh)} new friends joined since your last visit!`)}</p>}

    <div className={"mt-3 rounded-2xl border p-3 " + T.line + " " + T.panel} data-testid="club-crew-next">
      <div className="flex items-center justify-between text-[13px] font-bold">
        <span className="text-[#eef6ff]">{open ? tx(`${ar(percent)}% دلوقتي`,`${ar(percent)}% now`) : tx("لسه ما بدأش","Not started yet")}</span>
        <span className={T.accentText}>{left > 0 ? tx(`فاضل ${ar(left)} مكان`,`${ar(left)} seats left`) : tx("الجروب كامل","Crew full")}</span>
      </div>
      <div className="relative mt-3 h-3 rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={crew.maxMembers} aria-valuenow={counted} aria-label={tx("الأعضاء المحسوبين","Counting members")}>
        <div className="h-full rounded-full bg-[linear-gradient(270deg,#5ee6d6,#8b8cff)] motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${(Math.min(counted, crew.maxMembers) / crew.maxMembers) * 100}%` }} />
        {crew.milestones.map((m) => <span key={m} className="absolute top-1/2 translate-x-1/2 -translate-y-1/2" style={{ right: `${(m / crew.maxMembers) * 100}%` }}>
          <span className={"grid h-6 w-6 place-items-center rounded-full border-2 " + (counted >= m ? "border-[#5ee6d6] bg-[#0f3a3c] text-[#a8fff3]" : "border-white/25 bg-[#0a1124] text-[#c2d0ea]")}><Gem size={12} aria-hidden="true" /></span>
        </span>)}
      </div>
      <div className={"relative mt-1 h-4 text-[11px] font-bold " + T.soft}>
        {crew.milestones.map((m) => <span key={m} className="absolute translate-x-1/2" style={{ right: `${(m / crew.maxMembers) * 100}%` }}>{ar(m)}</span>)}
      </div>
      <p className={"mt-1 text-[13.5px] leading-6 " + T.soft}>{tx("عند كل جوهرة على الخط، كل واحد محسوب في الجروب ياخد جوهرة.","At each gem milestone, every counting member gets a gem.")}</p>
    </div>

    {left > 0 && <button type="button" onClick={() => void copyCode()} data-testid="club-crew-code-chip"
      className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#5ee6d6]/50 text-[14px] text-[#c2d0ea]">
      <span>{tx("كود الجروب","Crew code")}</span><b className="font-black tracking-[.3em] text-[#eef6ff] [direction:ltr]">{crew.code}</b>
      <Copy size={15} aria-hidden="true" /><span className="text-[12.5px]">{copied === "code" ? tx("اتنسخ","Copied") : tx("انسخ","Copy")}</span></button>}
    {left > 0 && <button type="button" onClick={() => void share()} data-testid="club-crew-share-link"
      className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-bold text-[#a8fff3]"><Share2 size={15} aria-hidden="true" />{tx("ابعت لينك الجروب","Share crew link")}</button>}

    <p className="mt-4 flex items-center gap-1.5 text-[14px] font-black"><Users size={15} className={T.accentIcon} aria-hidden="true" />{tx("اللي في الجروب","Crew members")}</p>
    <ul className="mt-2 grid grid-cols-2 gap-1.5" data-testid="club-crew-members" aria-label={tx("أعضاء الجروب","Crew members")}>
      {crew.members.map((m, i) => {
        const st = STATE_TEXT[seatState(m)];
        const lit = seatState(m) === "COUNTS";
        return <li key={i} className={"flex min-w-0 items-center gap-2 rounded-2xl px-2 py-1.5 " + (m.me ? "border border-[#b3a8ff]/60 bg-[#b3a8ff]/10" : T.panel)}>
          <span className={"grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-black " + (m.me && lit ? "bg-[#b3a8ff] text-[#1c1450]" : lit ? "bg-[#5ee6d6] text-[#04221f]" : "border-2 border-dashed border-[#5ee6d6]/70 text-[#eef6ff]")}>{initial(m.name)}</span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 truncate text-[14px] font-bold text-[#eef6ff]">{m.name}{m.me ? tx(" (إنت)"," (You)") : ""}
              {m.founder && <Crown size={13} className="shrink-0 text-[#ffe08a]" aria-label={tx("مؤسس الجروب","Crew founder")} />}</span>
            <span className={"flex items-center gap-1 text-[12px] " + st.cls}><st.Icon size={11} aria-hidden="true" />{tx(st.text, ({COUNTS:"Counting ✓",IDLE:"Not counting until next visit",WAITING:"Waiting for student ID",RENEW:"Needs this year’s student ID"})[seatState(m)])}</span>
          </span>
          {m.memberId !== null && <button type="button" disabled={busy || demo} onClick={() => onRemove(m.memberId!)} aria-label={tx(`شيل ${m.name} من الجروب`,`Remove ${m.name} from the crew`)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/15 text-[#c2d0ea]"><UserMinus size={14} aria-hidden="true" /></button>}
        </li>;
      })}
    </ul>
    {crew.isFounder && crew.members.some((m) => m.memberId !== null) && <p className={"mt-2 text-[12.5px] " + T.soft}>{tx("إنت مؤسس الجروب: تقدر تشيل اللي دخل وما ورّاش كارنيهه، عشان مكانه يفضى لحد تاني.","As founder, you can remove members who joined but haven't verified their ID to free a seat.")}</p>}
  </div>;
}
