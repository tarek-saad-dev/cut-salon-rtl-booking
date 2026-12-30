"use client";
import { useCallback, useEffect, useState } from "react";
import type { ClubCrewPreview, ClubSchool } from "@/lib/club/clubSchool";
import { useClubFun } from "../fun/ClubFunContext";
import { clearInvite, crewMessage, readInvite } from "../UniversityCrew";
import { SAMPLE, SAMPLE_CREW, SAMPLE_CREW_SOLO, SAMPLE_INVITE } from "./studentSamples";

export type StudentStatus = "loading" | "hidden" | "ready";
export type Invite = { code: string; preview: ClubCrewPreview };

const MESSAGES: Record<string, string> = {
  SCHOOL_DISABLED: "المدرسة دي مش متاحة في CUT CLUB.",
  SCHOOL_NAME_INVALID: "اكتب اسم المدرسة كامل.",
  TOO_MANY_NEW_SCHOOLS: "ضفت مدارس جديدة كتير الشهر ده. اختار من القايمة.",
  CHANGE_AT_CASHIER: "كارنيهك متأكد على مدرسة أو جروب تاني. عشان تغيّر، قول للكاشير في زيارتك الجاية.",
  USE_CREW: "الجامعات بقت جروبات: أسس جروب أو ادخل بكود صاحبك.",
};
export const say = (code?: string) => MESSAGES[code ?? ""] ?? crewMessage(code);

const NONE = { ...SAMPLE, status: "NONE" as const, school: null, seats: [], board: [] };

/** The preview's sample for ?school=…, so each state can be looked at without a session. */
export function demoState(v: string | null): { data: ClubSchool; invite: Invite | null } {
  if (v === "crew-invite") return { data: NONE, invite: { code: "TK7H2Q", preview: SAMPLE_INVITE } };
  if (v === "join" || v === "school-join" || v === "crew-join") return { data: NONE, invite: null };
  if (v === "pending") return { data: { ...SAMPLE, status: "PENDING" }, invite: null };
  if (v === "crew") return { data: SAMPLE_CREW, invite: null };
  if (v === "crew-solo") return { data: SAMPLE_CREW_SOLO, invite: null };
  return { data: SAMPLE, invite: null };
}

/**
 * The signed-in member's school or crew, and the calls that change it. Used by the small tile on the
 * CUT CLUB home and by the school and crew pages. The first failed load (signed out, schools off,
 * cashier down) hides everything; a later failure keeps what is shown and says why.
 */
export function useStudent() {
  const { demo } = useClubFun();
  const [data, setData] = useState<ClubSchool | null>(null);
  const [status, setStatus] = useState<StudentStatus>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);

  const load = useCallback((init?: RequestInit, url = "/api/club/school") => fetch(url, { credentials: "same-origin", cache: "no-store", ...init })
    .then(async (r) => {
      const body = await r.json().catch(() => null) as (ClubSchool & { code?: string }) | { ok: false; code?: string } | null;
      if (!r.ok || !body || body.ok !== true) {
        setStatus((cur) => { if (cur !== "loading") setError(say((body as { code?: string } | null)?.code)); return cur === "loading" ? "hidden" : cur; });
        return false;
      }
      setData(body); setStatus("ready"); setError("");
      return true;
    })
    .catch(() => { setStatus((cur) => (cur === "loading" ? "hidden" : cur)); return false; }), []);

  useEffect(() => {
    if (!demo) { void load(); return; }
    const s = demoState(new URLSearchParams(window.location.search).get("school"));
    setData(s.data); setInvite(s.invite); setStatus("ready");
  }, [demo, load]);

  // A friend's invite link (kept through sign-in): who asked and how full the crew is.
  useEffect(() => {
    if (demo || status !== "ready") return;
    const code = readInvite();
    if (!code || data?.crew?.code === code) { if (code) clearInvite(); setInvite(null); return; }
    let live = true;
    fetch(`/api/club/crew?code=${code}`, { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json()).then((b) => { if (!live) return; if (b?.ok) setInvite({ code, preview: b.crew }); else clearInvite(); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [demo, status, data?.crew?.code]);

  const call = async (method: "POST" | "DELETE", body: unknown, url: string) => {
    if (demo) return false;
    setBusy(true); setError("");
    const ok = await load({ method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }, url);
    setBusy(false);
    return ok;
  };
  const leave = () => call("DELETE", undefined, "/api/club/school");
  const acceptInvite = async () => { if (!invite) return; await call("POST", { action: "join", code: invite.code }, "/api/club/crew"); clearInvite(); setInvite(null); };
  const dropInvite = () => { clearInvite(); setInvite(null); };

  return { demo: !!demo, data, status, busy, error, setError, invite, call, leave, acceptInvite, dropInvite };
}

/** Story rings: unseen rings spin until opened once on this device. */
export function useStorySeen() {
  const [seen, setSeen] = useState({ SCHOOL: true, UNIVERSITY: true });
  useEffect(() => {
    try { setSeen({ SCHOOL: window.localStorage.getItem("cutclub-school-story-seen-v1") === "1", UNIVERSITY: window.localStorage.getItem("cutclub-crew-story-seen-v1") === "1" }); }
    catch { setSeen({ SCHOOL: false, UNIVERSITY: false }); }
  }, []);
  const mark = (k: "SCHOOL" | "UNIVERSITY") => {
    setSeen((s) => ({ ...s, [k]: true }));
    try { window.localStorage.setItem(k === "UNIVERSITY" ? "cutclub-crew-story-seen-v1" : "cutclub-school-story-seen-v1", "1"); } catch { /* private mode */ }
  };
  return { seen, mark };
}
