import type { AvailableSlot } from "@/lib/booking-api";

function slotMinutes(slot: AvailableSlot): number {
  const [h, m] = slot.time.split(":").map((x) => Number(x));
  return (slot.dayOffset ?? 0) * 1440 + (h || 0) * 60 + (m || 0);
}

/**
 * Show at most one start per grid window (15 minutes by default).
 *
 * Nearest-barber times are a union of every barber's own free windows, so the
 * list mixes 4:00, 4:10, 4:15, 4:25… Within each window we keep the on-grid
 * time when there is one, otherwise the earliest real start, so nobody loses
 * availability and the list reads cleanly. Slots for which `keep` is true
 * (the selected one) always stay.
 */
export function tidySlotsToGrid(
  slots: AvailableSlot[],
  gridMinutes = 15,
  keep?: (slot: AvailableSlot) => boolean,
): AvailableSlot[] {
  if (gridMinutes <= 1) return slots;
  const chosen = new Map<number, AvailableSlot>();
  const kept: AvailableSlot[] = [];
  for (const slot of slots) {
    if (keep?.(slot)) {
      kept.push(slot);
      continue;
    }
    const mins = slotMinutes(slot);
    const bucket = Math.floor(mins / gridMinutes);
    const prev = chosen.get(bucket);
    if (!prev) {
      chosen.set(bucket, slot);
      continue;
    }
    const prevMins = slotMinutes(prev);
    const onGrid = mins % gridMinutes === 0;
    const prevOnGrid = prevMins % gridMinutes === 0;
    if ((onGrid && !prevOnGrid) || (onGrid === prevOnGrid && mins < prevMins)) {
      chosen.set(bucket, slot);
    }
  }
  const keptBuckets = new Set(kept.map((s) => Math.floor(slotMinutes(s) / gridMinutes)));
  const out = [...kept, ...[...chosen.entries()].filter(([b]) => !keptBuckets.has(b)).map(([, s]) => s)];
  return out.sort((a, b) => slotMinutes(a) - slotMinutes(b));
}
