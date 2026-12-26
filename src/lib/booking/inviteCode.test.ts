import { beforeEach, describe, expect, it } from "vitest";
import { clearInviteCode, inviteLink, normalizeInviteCode, readInviteCode, saveInviteCodeFromUrl } from "./inviteCode";
const CODE = "CUT-0123456789ABCDEF01234567";
describe("invite link code", () => {
  beforeEach(() => localStorage.clear());
  it("keeps a valid code from the link for 30 days, then forgets it", () => {
    expect(saveInviteCodeFromUrl("?ref=" + CODE.toLowerCase(), 1000)).toBe(CODE);
    expect(readInviteCode(1000 + 29 * 86400000)).toBe(CODE);
    expect(readInviteCode(1000 + 31 * 86400000)).toBeNull();
  });
  it("ignores anything that is not a CUT code", () => {
    expect(saveInviteCodeFromUrl("?ref=AHMED")).toBeNull();
    expect(saveInviteCodeFromUrl("?mode=nearest")).toBeNull();
    expect(readInviteCode()).toBeNull();
    expect(normalizeInviteCode("CUT-XYZ")).toBeNull();
  });
  it("forgets the code after the booking", () => {
    saveInviteCodeFromUrl("?ref=" + CODE);
    clearInviteCode();
    expect(readInviteCode()).toBeNull();
  });
  it("builds the share link on the booking page", () => {
    expect(inviteLink(CODE)).toBe("https://cutsaloon.com/book?ref=" + CODE);
  });
});
