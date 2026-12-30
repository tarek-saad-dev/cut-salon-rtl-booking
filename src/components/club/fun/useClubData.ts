"use client";
/**
 * Data for the playful CUT CLUB screens: the reward catalog, the member's referral code and tree,
 * and the three writes (buy a reward, open a box, create the referral code). The cashier system
 * decides every write; this only sends what the member confirmed. With preview data nothing is sent.
 */
import { useCallback, useEffect, useState } from "react";
import type { BoxResult, Catalog, MysteryBox, Reward } from "../rewardLabels";
import { localizedClubLabel } from "../clubLanguage";
import { gemsOf } from "../rewardLabels";
import type { ClubReferralTree } from "@/lib/club/clubReferralTree";
import { useClubFun } from "./ClubFunContext";
import { demoDraw } from "./demoData";
import { spendFetch } from "@/lib/club/freshCode";

export type Load = "loading" | "ready" | "sign-in" | "off" | "error";

/** One key per attempt; a retry of the same attempt reuses it, so nothing is ever charged twice. */
export const newKey = () => typeof crypto !== "undefined" && "randomUUID" in crypto
  ? crypto.randomUUID()
  : Array.from({ length: 32 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");

export function useCatalog() {
  const { demo } = useClubFun();
  const [catalog, setCatalog] = useState<Catalog | null>(demo ? demo.catalog : null);
  const [status, setStatus] = useState<Load>(demo ? "ready" : "loading");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    setStatus("loading");
    fetch("/api/club/rewards", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async r => {
        if (r.status === 401 || r.status === 403) { setStatus("sign-in"); return; }
        if (!r.ok) throw Error("CATALOG_UNAVAILABLE");
        const data = await r.json() as Catalog;
        if (!data.ok || !Array.isArray(data.items)) throw Error("CATALOG_INVALID");
        setCatalog(data); setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [reload, demo]);
  const refresh = useCallback(() => setReload(n => n + 1), []);
  return { catalog, setCatalog, status, setStatus, refresh, demo: !!demo };
}

export type Bought = Readonly<{ nameAr: string; nameEn?: string | null; coinsCharged: number; gemsCharged: number; balanceAfter: number; voucherCode: string; expiresAfterDays: number | null }>;
export type WriteResult<T> = { ok: true; value: T } | { ok: false; reason: "sign-in" | "refused" | "failed" };

async function postPurchase(body: Record<string, unknown>) {
  const r = await spendFetch("/api/club/rewards/purchase", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null) as Record<string, unknown> | null;
  return { r, data };
}

/** Buy one reward with the member's coins (and gems when it costs gems). */
export async function buyReward(item: Reward, key: string, catalog: Catalog, demo: boolean): Promise<WriteResult<Bought>> {
  const gems = gemsOf(item);
  if (demo) {
    return { ok: true, value: { nameAr: item.nameAr, nameEn:item.nameEn, coinsCharged: item.priceCoins, gemsCharged: gems,
      balanceAfter: Math.max(0, (catalog.balance ?? 0) - item.priceCoins), voucherCode: "CUT-PREVIEW-" + key.slice(0, 8).toUpperCase(),
      expiresAfterDays: item.expiresAfterDays } };
  }
  try {
    const { r, data } = await postPurchase(gems > 0
      ? { itemId: item.id, expectedCoins: item.priceCoins, expectedGems: gems, idempotencyKey: key }
      : { itemId: item.id, expectedCoins: item.priceCoins, idempotencyKey: key });
    if (r.ok && data?.ok && typeof data.balanceAfter === "number" && typeof data.coinsCharged === "number" && typeof data.voucherCode === "string") {
      return { ok: true, value: { nameAr: item.nameAr, nameEn:item.nameEn, coinsCharged: data.coinsCharged, gemsCharged: typeof data.gemsCharged === "number" ? data.gemsCharged : 0,
        balanceAfter: data.balanceAfter, voucherCode: data.voucherCode, expiresAfterDays: item.expiresAfterDays } };
    }
    if (r.status === 401 || r.status === 403) return { ok: false, reason: "sign-in" };
    if (r.status === 409) return { ok: false, reason: "refused" };
    return { ok: false, reason: "failed" };
  } catch { return { ok: false, reason: "failed" }; }
}

/** Open a mystery box with coins. The prize is drawn by the cashier system, never here. */
export async function openBox(box: MysteryBox, key: string, balance: number | null, demo: boolean): Promise<WriteResult<BoxResult>> {
  if (demo) {
    const p = box.prizes[demoDraw(box.prizes)];
    return { ok: true, value: { boxNameAr: box.nameAr, boxNameEn:box.nameEn, prizeNameAr: p.nameAr, kind: p.kind, discountPercent: p.discountPercent,
      coinsCharged: box.priceCoins, balanceAfter: Math.max(0, (balance ?? 0) - box.priceCoins), voucherCode: "CUT-PREVIEW-" + key.slice(0, 8).toUpperCase() } };
  }
  try {
    const { r, data } = await postPurchase({ itemId: box.id, expectedCoins: box.priceCoins, idempotencyKey: key });
    const prize = data?.prize as { nameAr: string; kind: "FREE_SERVICE" | "DISCOUNT_PERCENT"; discountPercent: number | null } | undefined;
    if (r.ok && data?.ok && prize && typeof data.coinsCharged === "number" && typeof data.balanceAfter === "number" && typeof data.voucherCode === "string") {
      return { ok: true, value: { boxNameAr: box.nameAr, boxNameEn:box.nameEn, prizeNameAr: prize.nameAr, kind: prize.kind, discountPercent: prize.discountPercent,
        coinsCharged: data.coinsCharged, balanceAfter: data.balanceAfter, voucherCode: data.voucherCode } };
    }
    if (r.status === 401 || r.status === 403) return { ok: false, reason: "sign-in" };
    if (r.status === 409) return { ok: false, reason: "refused" };
    return { ok: false, reason: "failed" };
  } catch { return { ok: false, reason: "failed" }; }
}

export type Referral =
  | { status: "LINK_REQUIRED"; code: null }
  | { status: "NOT_ACTIVATED" | "ACTIVE"; code: string | null; canActivate: boolean; summary: { successfulReferrals: number } };
export type ActiveTree = Extract<ClubReferralTree, { status: "ACTIVE" }>;

export function useReferral() {
  const { demo } = useClubFun();
  const [referral, setReferral] = useState<Referral | null>(demo
    ? { status: "ACTIVE", code: demo.referralCode, canActivate: false, summary: { successfulReferrals: demo.successfulReferrals } } : null);
  const [status, setStatus] = useState<Load>(demo ? "ready" : "loading");
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    fetch("/api/club/referrals", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async r => {
        if (r.status === 401 || r.status === 403) { setStatus("sign-in"); return; }
        const body = await r.json().catch(() => null) as { ok?: boolean; code?: string; referral?: Referral } | null;
        if (r.status === 503 && body?.code === "REFERRALS_NOT_RELEASED") { setStatus("off"); return; }
        if (!r.ok || body?.ok !== true || !body.referral) { setStatus("error"); return; }
        setReferral(body.referral); setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [demo]);
  /** Create the member's own code from a past paid visit. The cashier system decides if it can. */
  const activate = useCallback(async (): Promise<"ok" | "paid-visit" | "unavailable"> => {
    if (demo) return "unavailable";
    try {
      const r = await fetch("/api/club/referrals", { method: "POST", credentials: "same-origin", cache: "no-store" });
      const body = await r.json().catch(() => null) as { ok?: boolean; code?: string; referral?: Referral } | null;
      if (r.ok && body?.ok === true && body.referral) { setReferral(body.referral); return body.referral.status === "ACTIVE" ? "ok" : "paid-visit"; }
      if (r.status === 409 && body?.code === "PAID_VISIT_REQUIRED") return "paid-visit";
      return "unavailable";
    } catch { return "unavailable"; }
  }, [demo]);
  return { referral, status, activate };
}

export function useTree() {
  const { demo } = useClubFun();
  const [tree, setTree] = useState<ActiveTree | null>(demo ? demo.tree : null);
  const [status, setStatus] = useState<Load>(demo ? "ready" : "loading");
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    fetch("/api/club/referrals/tree", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async r => {
        if (r.status === 401 || r.status === 403 || r.status === 503) { setStatus("off"); return; }
        const body = await r.json().catch(() => null) as { ok?: boolean; tree?: ClubReferralTree } | null;
        if (!r.ok || body?.ok !== true || !body.tree) { setStatus("error"); return; }
        if (body.tree.status !== "ACTIVE") { setStatus("off"); return; }
        setTree(body.tree); setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [demo]);
  return { tree, status };
}

/** Arabic count words for friends, so a zero never shows as a bare "٠". */
export function friendsWord(n: number): string {
  const ar = n.toLocaleString("ar-EG");
  if (n === 0) return "ولا صاحب";
  if (n === 1) return "صاحب واحد";
  if (n === 2) return "صاحبين";
  if (n <= 10) return `${ar} أصحاب`;
  return `${ar} صاحب`;
}
export function coinsWord(n: number, lang: "ar"|"en" = "ar"): string { return lang === "en" ? `${n.toLocaleString("en-GB")} ${n===1?"coin":"coins"}` : `${n.toLocaleString("ar-EG")} كوين`; }
export function gemsWordN(n: number, lang: "ar"|"en" = "ar"): string {
  if(lang === "en") return `${n.toLocaleString("en-GB")} ${n===1?"gem":"gems"}`;
  const ar = n.toLocaleString("ar-EG");
  return n === 1 ? "جوهرة" : n === 2 ? "جوهرتين" : n <= 10 ? `${ar} جواهر` : `${ar} جوهرة`;
}
/** What a tree milestone gives, in words. */
export function milestonePrize(p: { coins: number; gems: number; titleAr: string | null }, lang: "ar"|"en" = "ar"): string {
  return [p.coins ? coinsWord(p.coins,lang) : "", p.gems ? gemsWordN(p.gems,lang) : "", p.titleAr ? lang === "en" ? `title: ${localizedClubLabel(lang,p.titleAr)}` : `لقب «${p.titleAr}»` : ""].filter(Boolean).join(lang === "en" ? " and " : " و");
}
