import { describe, expect, it } from "vitest";
import { pathSpots } from "./RewardPath";
import { DEMO } from "./demoData";

const tree = DEMO.tree;

describe("CUT CLUB reward path", () => {
  it("a new member sees four friends to invite and a gift with the whole total", () => {
    const empty = { ...tree, size: 0, direct: 0, level2: 0, nodes: [], milestones: { ...tree.milestones, next: { size: 5, needed: 5, coins: 25, gems: 0, titleAr: null } } };
    const { spots, needed } = pathSpots(empty, [], 0, 0);
    expect(needed).toBe(5);
    expect(spots.map(s => s.kind)).toEqual(["seed", "seed", "seed", "seed", "gift"]);
    expect(spots.slice(0, 4).map(s => s.kind === "seed" ? s.gain.coins : 0)).toEqual([25, 50, 75, 100]);
    const gift = spots[4];
    expect(gift.kind === "gift" && gift.gain.coins + gift.bonus.coins).toBe(150);
    expect(gift.kind === "gift" && gift.gain.gems + gift.bonus.gems).toBe(5);
  });
  it("friends already in fill the branch, oldest first, and the newest are marked", () => {
    const { spots } = pathSpots(tree, ["عمر", "يوسف", "مازن", "علي"], 4, 1);
    expect(spots.slice(0, 4).map(s => s.kind === "friend" ? `${s.name}:${s.fresh}` : s.kind)).toEqual(["عمر:false", "يوسف:false", "مازن:false", "علي:true"]);
    expect(spots[4].kind).toBe("gift");
  });
  it("a long stretch to the next gift shows the next four friends and the gift", () => {
    const t2 = { ...tree, size: 10, milestones: { ...tree.milestones, steps: tree.milestones.steps.map(s => ({ ...s, reached: s.size <= 10 })), next: { size: 25, needed: 15, coins: 0, gems: 3, titleAr: "سفير CUT" } } };
    const { spots, skipped } = pathSpots(t2, [], 10, 0);
    expect(spots.length).toBe(5);
    expect(skipped).toBe(10);
    const gift = spots[4];
    expect(gift.kind === "gift" && gift.gain.coins).toBe(375);
  });
  it("shows nothing once every gift is reached", () => {
    expect(pathSpots({ ...tree, milestones: { ...tree.milestones, next: null } }, [], 60, 0).spots).toEqual([]);
  });
});
