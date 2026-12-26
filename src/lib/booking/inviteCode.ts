/**
 * A friend's CUT referral code from an invite link (https://cutsaloon.com/book?ref=CUT-…).
 * Kept on this browser for 30 days and sent with the booking, so the cashier finds it
 * already on the customer; the cashier still checks it before any discount.
 */
const KEY = "cut_invite_ref_v1";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const CODE = /^CUT-[0-9A-F]{24}$/;

export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 40) return null;
  const code = raw.trim().toUpperCase();
  return CODE.test(code) ? code : null;
}

export function inviteLink(code: string): string {
  return `https://cutsaloon.com/book?ref=${encodeURIComponent(code)}`;
}

export function saveInviteCodeFromUrl(search: string, now = Date.now()): string | null {
  const code = normalizeInviteCode(new URLSearchParams(search).get("ref"));
  if (!code) return null;
  try { localStorage.setItem(KEY, JSON.stringify({ code, savedAt: now })); } catch { /* private mode */ }
  return code;
}

export function readInviteCode(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code?: unknown; savedAt?: unknown };
    const code = normalizeInviteCode(v.code);
    if (!code || typeof v.savedAt !== "number" || now - v.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return code;
  } catch { return null; }
}

export function clearInviteCode(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
