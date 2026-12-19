/** Opening status from the verified branch hours, evaluated in Alexandria (Africa/Cairo) time. */
type OpeningHours = { days: readonly string[]; opens: string; closes: string };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const minutes = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

function cairoClock(now: Date): { day: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return { day: DAYS.indexOf(get("weekday") as (typeof DAYS)[number]), minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** A span that closes at or before it opens (e.g. 11:30–02:00, 13:00–00:00) runs past midnight. */
export function isOpenAt(hours: readonly OpeningHours[], now: Date = new Date()): boolean {
  const { day, minute } = cairoClock(now);
  const today = DAYS[day], yesterday = DAYS[(day + 6) % 7];
  return hours.some(span => {
    const open = minutes(span.opens), close = minutes(span.closes);
    const overnight = close <= open;
    if (span.days.includes(today) && minute >= open && (overnight || minute < close)) return true;
    return overnight && span.days.includes(yesterday) && minute < close;
  });
}
