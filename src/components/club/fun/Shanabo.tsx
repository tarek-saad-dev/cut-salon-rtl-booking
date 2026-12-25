"use client";
/**
 * «شنبو» — CUT CLUB's own mascot: a round barbershop regular with a tall pompadour,
 * a handlebar mustache and a burgundy CUT cape. Original artwork drawn in code (no
 * borrowed characters). One SVG, five moods that map to what the member is feeling.
 */
import { motion, useReducedMotion } from "framer-motion";

export type ShanaboMood = "idle" | "happy" | "wow" | "wink" | "oops";

const INK = "#21131a";
const SKIN = "#f3cba4";
const SKIN_SHADE = "#e2ac80";
const CAPE = "#7a2638";
const CAPE_DARK = "#5a1a29";
const CREAM = "#f6e3cc";

const fill = { transformBox: "fill-box" as const, transformOrigin: "center" as const };

function Eyes({ mood, still }: { mood: ShanaboMood; still: boolean }) {
  if (mood === "happy") {
    return <g fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round">
      <path d="M62 120 Q76 104 90 120" /><path d="M110 120 Q124 104 138 120" />
    </g>;
  }
  const big = mood === "wow";
  const rx = big ? 18 : 15;
  const ry = big ? 21 : 17;
  const left = mood === "wink"
    ? <path d="M62 120 Q76 128 90 120" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    : <g>
      <ellipse cx="76" cy="118" rx={rx} ry={ry} fill="#fff" />
      <circle cx="78" cy={mood === "oops" ? 124 : 121} r={big ? 9 : 8} fill={INK} />
      <circle cx="81" cy={mood === "oops" ? 120 : 116} r="3" fill="#fff" />
    </g>;
  const right = <g>
    <ellipse cx="124" cy="118" rx={rx} ry={ry} fill="#fff" />
    <circle cx="126" cy={mood === "oops" ? 124 : 121} r={big ? 9 : 8} fill={INK} />
    <circle cx="129" cy={mood === "oops" ? 120 : 116} r="3" fill="#fff" />
  </g>;
  return <motion.g style={fill}
    animate={still || mood !== "idle" ? undefined : { scaleY: [1, 1, 0.08, 1, 1] }}
    transition={{ duration: 4.2, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity }}>
    {left}{right}
  </motion.g>;
}

function Brows({ mood }: { mood: ShanaboMood }) {
  const lift = mood === "wow" ? -10 : mood === "happy" ? -4 : 0;
  const tilt = mood === "oops" ? 10 : mood === "wink" ? -6 : 0;
  return <g fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`translate(0 ${lift})`}>
    <path d={`M63 ${96 + tilt} Q76 ${90} 89 ${96 - tilt}`} />
    <path d={`M111 ${96 - (mood === "oops" ? tilt : 0)} Q124 ${90} 137 ${96 + (mood === "oops" ? tilt : 0)}`} />
  </g>;
}

function Mouth({ mood }: { mood: ShanaboMood }) {
  if (mood === "happy" || mood === "wink") {
    return <g>
      <path d="M84 158 Q100 184 116 158 Z" fill="#6b2232" />
      <path d="M92 168 Q100 176 108 168 Q100 164 92 168 Z" fill="#e8798a" />
    </g>;
  }
  if (mood === "wow") return <ellipse cx="100" cy="170" rx="8" ry="10" fill="#6b2232" />;
  if (mood === "oops") return <path d="M88 164 Q94 158 100 164 Q106 170 112 164" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
  return <path d="M89 160 Q100 170 111 160" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />;
}

/** The handlebar mustache; its tips curl up when he is happy or surprised. */
function Mustache({ mood }: { mood: ShanaboMood }) {
  const up = mood === "happy" || mood === "wow" || mood === "wink";
  return <motion.g style={fill}
    animate={up ? { rotate: [0, -3, 3, 0] } : undefined}
    transition={{ duration: 0.6, repeat: up ? Infinity : 0, repeatDelay: 1.4 }}>
    <path fill={INK} d={up
      ? "M100 143 C90 135 74 137 66 147 C60 154 52 152 48 142 C46 158 62 166 76 160 C86 156 94 152 100 150 C106 152 114 156 124 160 C138 166 154 158 152 142 C148 152 140 154 134 147 C126 137 110 135 100 143 Z"
      : "M100 143 C90 136 74 138 66 148 C60 155 52 156 47 150 C49 162 63 167 76 161 C86 157 94 153 100 151 C106 153 114 157 124 161 C137 167 151 162 153 150 C148 156 140 155 134 148 C126 138 110 136 100 143 Z"} />
  </motion.g>;
}

function Arms({ mood }: { mood: ShanaboMood }) {
  if (mood === "happy" || mood === "wow") {
    return <g fill={SKIN}>
      <ellipse cx="34" cy="104" rx="11" ry="19" transform="rotate(-35 34 104)" />
      <ellipse cx="166" cy="104" rx="11" ry="19" transform="rotate(35 166 104)" />
    </g>;
  }
  if (mood === "wink") {
    return <g fill={SKIN}>
      <ellipse cx="32" cy="160" rx="11" ry="19" transform="rotate(25 32 160)" />
      {/* thumbs up */}
      <g transform="rotate(-15 184 122)">
        <rect x="174" y="112" width="22" height="22" rx="9" />
        <rect x="180" y="94" width="10" height="24" rx="5" />
      </g>
    </g>;
  }
  return <g fill={SKIN}>
    <ellipse cx="32" cy="160" rx="11" ry="19" transform="rotate(25 32 160)" />
    <ellipse cx="168" cy="160" rx="11" ry="19" transform="rotate(-25 168 160)" />
  </g>;
}

export default function Shanabo({ mood = "idle", size = 120, className = "", title }: {
  mood?: ShanaboMood; size?: number; className?: string; title?: string;
}) {
  const reduced = useReducedMotion();
  const still = !!reduced;
  const body = still ? undefined
    : mood === "happy" ? { y: [0, -16, 0], scaleY: [1, 1.04, 0.96, 1] }
      : mood === "wow" ? { scale: [1, 1.06, 1] }
        : mood === "oops" ? { rotate: [0, -3, 3, -2, 0] }
          : { y: [0, -4, 0] };
  const bodyTransition = mood === "happy" ? { duration: 0.7, repeat: Infinity, repeatDelay: 0.5, ease: "easeOut" as const }
    : mood === "oops" ? { duration: 0.6 }
      : mood === "wow" ? { duration: 0.5, repeat: Infinity, repeatDelay: 1 }
        : { duration: 2.6, repeat: Infinity, ease: "easeInOut" as const };
  return <svg viewBox="0 0 200 222" width={size} height={size * 1.11} className={className}
    role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    data-testid="shanabo" data-mood={mood}>
    <ellipse cx="100" cy="212" rx="52" ry="8" fill="#000" opacity=".25" />
    <motion.g style={fill} animate={body} transition={bodyTransition}>
      {/* feet */}
      <ellipse cx="78" cy="203" rx="17" ry="8" fill={INK} />
      <ellipse cx="122" cy="203" rx="17" ry="8" fill={INK} />
      <Arms mood={mood} />
      {/* round body + head */}
      <ellipse cx="100" cy="134" rx="72" ry="70" fill={SKIN} />
      <ellipse cx="100" cy="150" rx="66" ry="52" fill={SKIN_SHADE} opacity=".35" />
      {/* barber cape */}
      <clipPath id="shanabo-body"><ellipse cx="100" cy="134" rx="72" ry="70" /></clipPath>
      <g clipPath="url(#shanabo-body)">
        <path d="M20 188 Q100 174 180 188 L180 222 L20 222 Z" fill={CAPE} />
        <path d="M20 188 Q100 174 180 188" fill="none" stroke={CREAM} strokeWidth="5" />
        
        <text x="100" y="203" textAnchor="middle" fontSize="12" fontWeight="900" letterSpacing="3" fill={CREAM} fontFamily="system-ui, sans-serif">CUT</text>
      </g>
      {/* cheeks */}
      <ellipse cx="56" cy="142" rx="10" ry="6" fill="#e8907f" opacity=".55" />
      <ellipse cx="144" cy="142" rx="10" ry="6" fill="#e8907f" opacity=".55" />
      <Eyes mood={mood} still={still} />
      <Brows mood={mood} />
      <Mustache mood={mood} />
      <Mouth mood={mood} />
      {/* the pompadour */}
      <path fill={INK} stroke="#4a2c37" strokeWidth="3" d="M34 116 C26 78 52 50 86 48 C98 26 142 24 162 50 C178 70 174 98 164 114 C152 94 130 84 106 88 C80 90 58 98 34 116 Z" />
      <path d="M140 34 C160 22 184 34 176 54 C170 44 160 40 150 44 Z" fill={INK} stroke="#4a2c37" strokeWidth="3" />
      <path d="M92 46 C112 34 140 38 154 56" fill="none" stroke="#7a5260" strokeWidth="6" strokeLinecap="round" />
      <path d="M60 70 C70 60 82 56 92 58" fill="none" stroke="#7a5260" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      {mood === "oops" && <path d="M160 92 q6 10 0 16 q-6 -6 0 -16 Z" fill="#8fd0ff" />}
    </motion.g>
  </svg>;
}
