"use client";
import {useClubLanguage} from "./clubLanguage";
import type { ReactNode } from "react";
import { ArrowLeft, GraduationCap, School, Users } from "lucide-react";

/**
 * Schools and university crews each have their own look, so a student always knows which one they're in.
 * School: warm maroon with gold. University crew: deep navy with teal (violet for "you").
 * Every pair below was picked for clear contrast (text on its own background).
 */
export type StudentKind = "SCHOOL" | "UNIVERSITY";
export const THEME = {
  SCHOOL: {
    box: "border-[#e9c69b]/25 bg-[linear-gradient(180deg,#2a1b24_0%,#1a1117_55%,#140d12_100%)] text-[#fff6ea]",
    soft: "text-[#e6d2c2]", accentText: "text-[#ffe7c4]", accentIcon: "text-[#f5c451]",
    panel: "bg-black/25", line: "border-white/10",
    primary: "bg-[#f5c451] text-[#2a1420] shadow-[0_5px_0_#b8860b] active:shadow-[0_1px_0_#b8860b]",
    chip: "bg-[#f5c451] text-[#2a1420]",
    step: "border-[#f5c451] bg-[#f5c451]/12",
    ring: "bg-[conic-gradient(from_200deg,#f5c451,#e98e7a,#b36ad0,#f5c451)]",
    ringInner: "bg-[#2a1a10] text-[#f5c451]",
  },
  UNIVERSITY: {
    box: "border-[#5ee6d6]/25 bg-[linear-gradient(180deg,#14233f_0%,#0e1830_55%,#0a1124_100%)] text-[#eef6ff]",
    soft: "text-[#c2d0ea]", accentText: "text-[#a8fff3]", accentIcon: "text-[#5ee6d6]",
    panel: "bg-[#0a1226]/70", line: "border-[#9fb3d9]/15",
    primary: "bg-[#5ee6d6] text-[#04221f] shadow-[0_5px_0_#1d8f84] active:shadow-[0_1px_0_#1d8f84]",
    chip: "bg-[#5ee6d6] text-[#04221f]",
    step: "border-[#5ee6d6] bg-[#5ee6d6]/12",
    ring: "bg-[conic-gradient(from_200deg,#5ee6d6,#8b8cff,#c08cff,#5ee6d6)]",
    ringInner: "bg-[#0e1a33] text-[#5ee6d6]",
  },
} as const;

export const cardBox = (k: StudentKind) => "mt-6 overflow-hidden rounded-[28px] border p-4 shadow-[0_18px_40px_-24px_rgba(0,0,0,.8)] sm:p-5 " + THEME[k].box;

export type Action = { label: string; href?: string; onClick?: () => void; testId?: string };

/** The one thing to do now: a labeled panel with a big button. Everything else on the card is detail. */
export function NextStep({ kind, title, body, action, secondary }: {
  kind: StudentKind; title: string; body?: ReactNode; action: Action; secondary?: Action;
}) {
  const {t:tx}=useClubLanguage();
  const t = THEME[kind];
  const btn = "mt-3 inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-black active:translate-y-[4px] " + t.primary;
  return <div className={"mt-4 rounded-3xl border-2 p-4 " + t.step} data-testid="club-student-next">
    <p className={"text-[12.5px] font-black tracking-wide " + t.accentText}>{tx("الخطوة الجاية","Next step")}</p>
    <h4 className="mt-1 text-[19px] font-black leading-7">{title}</h4>
    {body && <p className={"mt-1 text-[14.5px] leading-6 " + t.soft}>{body}</p>}
    {action.href
      ? <a href={action.href} className={btn} data-testid={action.testId ?? "club-student-next-action"}>{action.label}<ArrowLeft size={18} aria-hidden="true" /></a>
      : <button type="button" onClick={action.onClick} className={btn} data-testid={action.testId ?? "club-student-next-action"}>{action.label}<ArrowLeft size={18} aria-hidden="true" /></button>}
    {secondary && (secondary.href
      ? <a href={secondary.href} className={"mt-2 block h-10 text-center text-[14px] font-bold leading-10 underline underline-offset-4 " + t.soft}>{secondary.label}</a>
      : <button type="button" onClick={secondary.onClick} data-testid={secondary.testId} className={"mt-2 h-10 w-full text-[14px] font-bold underline underline-offset-4 " + t.soft}>{secondary.label}</button>)}
  </div>;
}

/** The story ring above each card, in that card's colors. */
export function StoryRing({ kind, seen, onOpen }: { kind: StudentKind; seen: boolean; onOpen: () => void }) {
  const {t:tx}=useClubLanguage();
  const t = THEME[kind];
  const crew = kind === "UNIVERSITY";
  return <button type="button" onClick={onOpen} data-testid="club-school-story"
    className={"group flex w-full items-center gap-3 rounded-2xl p-2.5 text-start [touch-action:manipulation] " + t.panel}>
    <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full p-[3px]">
      <span aria-hidden="true" className={"absolute inset-0 rounded-full " + (seen ? "bg-white/20" : t.ring + " motion-safe:animate-[spin_6s_linear_infinite]")} />
      <span className={"relative grid h-full w-full place-items-center rounded-full border-[3px] border-black/60 motion-safe:group-hover:scale-105 " + t.ringInner}>
        {crew ? <Users size={22} aria-hidden="true" /> : <GraduationCap size={22} aria-hidden="true" />}
      </span>
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-black">{crew ? tx("إزاي جروب الجامعة بيشتغل؟","How do university crews work?") : tx("إزاي المدارس بتشتغل؟","How do schools work?")}</span>
      <span className={"mt-0.5 block text-[13px] leading-5 " + t.soft}>{crew ? tx("5 ستوريز: من اللينك لحد الـ20%","5 Arabic stories: from invite to 20%") : tx("8 ستوريز قصيرة: من الكارنيه لحد الخصم","8 short Arabic stories: from student ID to discount")}</span>
    </span>
  </button>;
}

/** First screen for a student with no school or crew: two doors, each in its own colors. */
export function StudentDoors({ onPick }: { onPick: (k: StudentKind) => void }) {
  const {t:tx}=useClubLanguage();
  const door = (k: StudentKind, title: string, line: string, big: string, Icon: typeof School) => {
    const t = THEME[k];
    return <button type="button" onClick={() => onPick(k)} data-testid={"club-school-door-" + k.toLowerCase()}
      className={"flex w-full items-center gap-3 rounded-3xl border-2 p-4 text-start [touch-action:manipulation] " + t.box + " " + (k === "SCHOOL" ? "border-[#f5c451]/60" : "border-[#5ee6d6]/60")}>
      <span className={"grid h-14 w-14 shrink-0 place-items-center rounded-2xl " + t.chip}><Icon size={26} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] font-black leading-7">{title}</span>
        <span className={"block text-[14px] leading-6 " + t.soft}>{line}</span>
      </span>
      <span className={"shrink-0 rounded-2xl px-3 py-2 text-center text-[13px] font-black " + t.chip}>{big}</span>
    </button>;
  };
  return <div className="mt-4 space-y-3">
    {door("SCHOOL", tx("أنا في مدرسة","I'm at school"), tx("المدرسة كلها بتاخد خصم، وبيكبر مع كل زميل","The whole school gets a discount that grows with each classmate"), tx("لحد 40%","Up to 40%"), School)}
    {door("UNIVERSITY", tx("أنا في جامعة","I'm at university"), tx("أسس جروب صحاب، وكل صاحب يزوّد 1%","Create a crew: every friend adds 1%"), tx("لحد 20%","Up to 20%"), Users)}
  </div>;
}
