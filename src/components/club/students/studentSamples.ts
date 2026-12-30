import type { ClubCrewPreview, ClubSchool } from "@/lib/club/clubSchool";

/** The preview page plays with these samples and makes no calls. */
export const SAMPLE: ClubSchool = {
  ok: true, status: "VERIFIED", expiresOn: "2027-08-31", capEgp: 75,
  school: { id: 1, kind: "SCHOOL", name: "مدرسة النصر الثانوية", status: "ACTIVE",
    level: { level: 2, percent: 10, activeMembers: 12, open: true, maxPercent: 40, next: { level: 3, members: 20, percent: 15, membersNeeded: 8 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد"],
  board: [{ id: 1, name: "مدرسة النصر الثانوية", activeMembers: 12, percent: 10, mine: true }, { id: 2, name: "الرمل الثانوية", activeMembers: 9, percent: 5, mine: false }, { id: 3, name: "سان مارك", activeMembers: 6, percent: 5, mine: false }],
  services: [{ proId: 9, name: "حلاقة شعر" }, { proId: 20, name: "شعر ودقن" }],
};
const crewMember = (name: string, state: "COUNTS" | "IDLE" | "WAITING" | "RENEW", extra: Partial<{ memberId: number; founder: boolean; me: boolean }> = {}) =>
  ({ memberId: extra.memberId ?? null, name, checked: state === "COUNTS" || state === "IDLE", state, founder: !!extra.founder, me: !!extra.me });
/** A crew of 10: 7 counting (you, the founder, among them), 1 idle, 2 waiting for the card. */
export const SAMPLE_CREW: ClubSchool = {
  ...SAMPLE, capEgp: 50,
  school: { id: 7, kind: "UNIVERSITY", name: "شلة هندسة · جامعة طنطا", status: "ACTIVE",
    level: { level: 1, percent: 7, activeMembers: 7, open: true, maxPercent: 20, next: { level: 1, members: 8, percent: 8, membersNeeded: 1 } } },
  seats: ["عمر", "أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"],
  board: [{ id: 7, name: "شلة هندسة · جامعة طنطا", activeMembers: 7, percent: 7, mine: true }, { id: 8, name: "تجارة 2027 · جامعة طنطا", activeMembers: 5, percent: 5, mine: false }, { id: 9, name: "الصيادلة · جامعة الدلتا", activeMembers: 3, percent: 3, mine: false }],
  crew: { code: "TK7H2Q", crewName: "شلة هندسة", university: "جامعة طنطا", isFounder: true, maxMembers: 20, percentPerMember: 1, minMembersToOpen: 2, milestones: [5, 10, 15, 20], seatsTaken: 10,
    members: [
      crewMember("عمر", "COUNTS", { founder: true, me: true }),
      ...["أحمد", "يوسف", "مازن", "كريم", "زياد", "علي"].map((n) => crewMember(n, "COUNTS")),
      crewMember("سيف", "IDLE"), crewMember("حسن", "WAITING", { memberId: 31 }), crewMember("مروان", "WAITING", { memberId: 32 }),
    ] },
};
/** A crew someone just founded: only them, waiting for the card. */
export const SAMPLE_CREW_SOLO: ClubSchool = {
  ...SAMPLE_CREW, status: "PENDING", board: [],
  school: { ...SAMPLE_CREW.school!, level: { level: 0, percent: 0, activeMembers: 0, open: false, maxPercent: 20, next: { level: 0, members: 2, percent: 2, membersNeeded: 2 } } },
  crew: { ...SAMPLE_CREW.crew!, seatsTaken: 1, members: [crewMember("عمر", "WAITING", { founder: true, me: true })] },
};
export const SAMPLE_INVITE: ClubCrewPreview = { crewName: "شلة هندسة", university: "جامعة طنطا", founder: "عمر", seatsTaken: 9, maxMembers: 20, percent: 7, maxPercent: 20, full: false };

