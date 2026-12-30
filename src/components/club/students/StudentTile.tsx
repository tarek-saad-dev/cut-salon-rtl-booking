"use client";
/**
 * The small student tile on the CUT CLUB home: it says where the student stands in one line and opens
 * the school page or the crew page. A student with nothing yet sees the two doors side by side.
 * Hidden while schools are off.
 */
import { ChevronLeft, GraduationCap, School, Sparkles, Users } from "lucide-react";
import { seatState } from "../UniversityCrew";
import { THEME, type StudentKind } from "../studentTheme";
import { XpBar } from "./GameBits";
import { useStudent } from "./useStudent";

const ar = (n: number) => n.toLocaleString("ar-EG");
type Place = "school" | "crew";

export default function StudentTile({ go }: { go?: (to: Place) => void }) {
  const { data, status, invite } = useStudent();
  const open = (to: Place) => {
    if (go) go(to);
    else if (typeof window !== "undefined") window.location.href = "/club/" + to;
  };
  if (status !== "ready" || !data) return null;
  const s = data.school;

  if (!s) {
    if (invite) {
      const t = THEME.UNIVERSITY;
      return <button type="button" onClick={() => open("crew")} data-testid="club-student-tile" data-tile="invite" dir="rtl"
        className={"mt-6 flex w-full items-center gap-3 rounded-[24px] border-2 border-[#5ee6d6]/60 p-4 text-start [touch-action:manipulation] " + t.box}>
        <span className={"grid h-12 w-12 shrink-0 place-items-center rounded-2xl " + t.chip}><Sparkles size={22} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-black">{invite.preview.founder ? `${invite.preview.founder} عازمك على «${invite.preview.crewName}»` : `دعوة لـ«${invite.preview.crewName}»`}</span>
          <span className={"block text-[13.5px] " + t.soft}>{ar(invite.preview.seatsTaken)} من {ar(invite.preview.maxMembers)} في الجروب · شوف الدعوة</span>
        </span>
        <ChevronLeft size={20} className="shrink-0 text-[#a8fff3]" aria-hidden="true" />
      </button>;
    }
    const door = (k: StudentKind, to: Place, title: string, max: string, Icon: typeof School) => {
      const t = THEME[k];
      return <button type="button" onClick={() => open(to)} data-testid={"club-student-tile-" + to}
        className={"flex min-h-[108px] flex-col items-start justify-between rounded-[22px] border-2 p-3 text-start [touch-action:manipulation] " + t.box + " " + (k === "SCHOOL" ? "border-[#f5c451]/55" : "border-[#5ee6d6]/55")}>
        <span className={"grid h-10 w-10 place-items-center rounded-xl " + t.chip}><Icon size={20} aria-hidden="true" /></span>
        <span className="block w-full">
          <span className="block text-[15px] font-black leading-6">{title}</span>
          <span className={"flex items-center justify-between text-[13px] font-bold " + t.accentText}>{max}<ChevronLeft size={16} aria-hidden="true" /></span>
        </span>
      </button>;
    };
    return <section dir="rtl" lang="ar" className="mt-6" data-testid="club-student-tile" data-tile="doors" aria-label="خصم الطلاب">
      <p className="flex items-center gap-2 text-[16px] font-black text-[#f3dcc6]"><GraduationCap size={18} className="text-[#f5c451]" aria-hidden="true" />طالب؟ خصم مع زمايلك</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {door("SCHOOL", "school", "أنا في مدرسة", "لحد 40%", School)}
        {door("UNIVERSITY", "crew", "أنا في جامعة", "لحد 20%", Users)}
      </div>
    </section>;
  }

  const kind = s.kind;
  const t = THEME[kind];
  const l = s.level;
  const crew = kind === "UNIVERSITY" ? data.crew : null;
  const counted = crew ? crew.members.filter((m) => seatState(m) === "COUNTS").length : l.activeMembers;
  const target = crew ? ([crew.minMembersToOpen, ...crew.milestones].find((m) => m > counted) ?? null) : (l.next?.members ?? null);
  const me = crew?.members.find((m) => m.me);
  const line = data.status === "PENDING" || (me && seatState(me) === "WAITING") ? "ورّي الكارنيه للكاشير عشان تتحسب"
    : data.status === "EXPIRED" || (me && seatState(me) === "RENEW") ? "ورّي كارنيه السنة دي للكاشير"
    : target ? `فاضل ${ar(target - counted)} ${crew ? "صاحب" : "طالب"} على المستوى الجاي` : "وصلتوا لأعلى خصم";
  return <button type="button" onClick={() => open(kind === "UNIVERSITY" ? "crew" : "school")} dir="rtl" lang="ar"
    data-testid="club-student-tile" data-tile={kind === "UNIVERSITY" ? "crew" : "school"}
    className={"mt-6 block w-full rounded-[24px] border-2 p-4 text-start [touch-action:manipulation] " + t.box + " " + (kind === "SCHOOL" ? "border-[#f5c451]/45" : "border-[#5ee6d6]/45")}>
    <span className="flex items-center gap-3">
      <span className={"grid h-12 w-12 shrink-0 place-items-center rounded-2xl " + t.chip}>{kind === "UNIVERSITY" ? <Users size={22} aria-hidden="true" /> : <School size={22} aria-hidden="true" />}</span>
      <span className="min-w-0 flex-1">
        <span className={"block text-[12px] font-bold " + t.soft}>{kind === "UNIVERSITY" ? "جروبك" : "مدرستك"} · المستوى {ar(l.level)}</span>
        <span className="block truncate text-[17px] font-black leading-7">{crew?.crewName ?? s.name}</span>
      </span>
      <span className={"shrink-0 rounded-2xl px-2.5 py-1.5 text-center text-[18px] font-black leading-6 " + t.primary}>{l.open ? `${ar(l.percent)}%` : "لسه"}</span>
      <ChevronLeft size={20} className={"shrink-0 " + t.accentIcon} aria-hidden="true" />
    </span>
    {target && <span className="mt-3 block"><XpBar kind={kind} value={counted} max={target} label="التقدم للمستوى الجاي" /></span>}
    <span className={"mt-2 block text-[13.5px] font-bold " + t.accentText}>{line}</span>
  </button>;
}
