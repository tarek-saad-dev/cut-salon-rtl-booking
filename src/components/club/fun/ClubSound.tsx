"use client";
import { useClubLanguage } from "../clubLanguage";
import { useEffect, useState, type ReactNode } from "react";
import { Volume2, VolumeX, Vibrate } from "lucide-react";
import { canVibrate, setHapticOn, setSoundOn, soundScopeEnabled, useCutSoundPrefs } from "@/lib/sound/cutSounds";

/** Shown only when the server switched CUT CLUB sounds on (read after the page is in the browser). */
function useClubSoundsAvailable() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(soundScopeEnabled("club")); }, []);
  return on;
}

/** The quick mute button at the top of CUT CLUB. */
export function ClubSoundToggle() {
  const {lang,dir,t,locale} = useClubLanguage();
  const available = useClubSoundsAvailable();
  const { sound } = useCutSoundPrefs();
  if (!available) return null;
  return <button type="button" onClick={() => setSoundOn(!sound)} aria-pressed={sound} data-testid="club-sound-toggle" data-no-tap
    aria-label={sound ? t("اقفل أصوات CUT CLUB", "Mute CUT CLUB sounds") : t("شغّل أصوات CUT CLUB", "Enable CUT CLUB sounds")}
    className="grid h-11 w-11 place-items-center rounded-full bg-[#2a1c24] text-[#ffe3b0] [touch-action:manipulation] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#ffe3b0]">
    {sound ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
  </button>;
}

function Row({ label, on, onChange, icon, testId }: { label: string; on: boolean; onChange: (v: boolean) => void; icon: ReactNode; testId: string }) {
  return <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} data-testid={testId}
    className="flex min-h-14 w-full items-center gap-3 px-4 text-start [touch-action:manipulation]">
    <span className="text-[#ffe3b0]">{icon}</span>
    <span className="flex-1 text-[16px] font-bold text-[#fff6ea]">{label}</span>
    <span aria-hidden="true" className={"relative h-7 w-12 rounded-full transition-colors " + (on ? "bg-[#58cc7a]" : "bg-[#4a3a40]")}>
      <span className={"absolute top-1 h-5 w-5 rounded-full bg-white transition-[inset-inline-start] " + (on ? "start-6" : "start-1")} />
    </span>
  </button>;
}

/** Sound and vibration switches in «حسابي». Vibration only where the phone allows it (Android). */
export function ClubSoundSettings() {
  const {lang,dir,t,locale} = useClubLanguage();
  const available = useClubSoundsAvailable();
  const { sound, haptic } = useCutSoundPrefs();
  const [vib, setVib] = useState(false);
  useEffect(() => { setVib(canVibrate()); }, []);
  if (!available) return null;
  return <div className="divide-y divide-white/[.07] overflow-hidden rounded-[24px] bg-[#1d1319]" data-testid="club-sound-settings" data-no-tap>
    <Row label={t("أصوات CUT CLUB", "CUT CLUB sounds")} on={sound} onChange={setSoundOn} testId="club-sound-switch"
      icon={sound ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />} />
    {vib && <Row label={t("الاهتزاز", "Vibration")} on={haptic} onChange={setHapticOn} testId="club-haptic-switch" icon={<Vibrate className="h-5 w-5" aria-hidden="true" />} />}
  </div>;
}
