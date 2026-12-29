import { z } from 'zod';

/** Casher's answer for the signed-in member's school or university (CUT_CLUB_SCHOOLS_ENABLED). */
const count = z.number().int().nonnegative().safe();
const kind = z.enum(['SCHOOL', 'UNIVERSITY']);
const level = z.object({
  level: count, percent: z.number().min(0).max(40), activeMembers: count, open: z.boolean(), maxPercent: z.number().min(0).max(40),
  next: z.object({ level: count, members: count, percent: z.number().min(0).max(40), membersNeeded: count }).nullable(),
});
export const clubSchoolResponse = z.object({
  ok: z.literal(true),
  status: z.enum(['NONE', 'PENDING', 'VERIFIED', 'EXPIRED']),
  school: z.object({ id: count, kind, name: z.string().min(1).max(120), status: z.string().max(12), level }).nullable(),
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  seats: z.array(z.string().max(20)).max(120),
  board: z.array(z.object({ id: count, name: z.string().min(1).max(120), activeMembers: count, percent: z.number().min(0).max(40), mine: z.boolean() })).max(10),
  services: z.array(z.object({ proId: count, name: z.string().max(120) })).max(20),
  capEgp: z.number().int().nonnegative().max(200).nullable(),
  /** University crews only (older cashier builds leave it out). */
  crew: z.object({
    code: z.string().regex(/^[A-Z2-9]{6}$/),
    crewName: z.string().max(60), university: z.string().max(120), isFounder: z.boolean(),
    maxMembers: count.max(30), percentPerMember: count.max(5), minMembersToOpen: count.max(30), milestones: z.array(count).max(10),
    seatsTaken: count.max(30).optional(),
    members: z.array(z.object({ memberId: count.nullable(), name: z.string().max(20), checked: z.boolean(),
      state: z.enum(['COUNTS', 'IDLE', 'WAITING', 'RENEW']).optional(), founder: z.boolean(), me: z.boolean() })).max(30),
  }).nullable().optional(),
});
export type ClubSchool = z.infer<typeof clubSchoolResponse>;

export const clubSchoolSearchResponse = z.object({
  ok: z.literal(true),
  schools: z.array(z.object({ id: count, kind, name: z.string().min(1).max(120), activeMembers: count, percent: z.number().min(0).max(40), open: z.boolean() })).max(25),
});
export type ClubSchoolSearch = z.infer<typeof clubSchoolSearchResponse>['schools'];

/** What the member can send: pick a school by id, or name a new one with its kind. */
export const clubSchoolJoinRequest = z.union([
  z.object({ schoolId: z.number().int().positive().safe() }).strict(),
  z.object({ name: z.string().trim().min(3).max(120), kind }).strict(),
]);

/** University crews: found one, or join a friend's with the invite code. */
export const crewCode = z.string().trim().toUpperCase().regex(/^[A-Z2-9]{6}$/);
export const clubCrewRequest = z.union([
  z.object({ action: z.literal('create'), crewName: z.string().trim().min(2).max(40), university: z.string().trim().min(3).max(70) }).strict(),
  z.object({ action: z.literal('join'), code: crewCode }).strict(),
]);
export const clubCrewRemoveRequest = z.object({ memberId: z.number().int().positive().safe() }).strict();
export const clubCrewPreviewResponse = z.object({
  ok: z.literal(true),
  crew: z.object({
    crewName: z.string().max(60), university: z.string().max(120), founder: z.string().max(20),
    seatsTaken: count.max(30), maxMembers: count.max(30), percent: z.number().min(0).max(20), maxPercent: z.number().min(0).max(20), full: z.boolean(),
  }),
});
export type ClubCrewPreview = z.infer<typeof clubCrewPreviewResponse>['crew'];
