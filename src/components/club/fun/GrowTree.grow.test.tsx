import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import GrowTree from "./GrowTree";
import { useTreeGrowth } from "./InviteCard";

afterEach(() => { cleanup(); window.localStorage.clear(); });

describe("referral tree grows when a friend joins", () => {
  it("marks the newest friends and says the tree grew", () => {
    render(<GrowTree friends={["سيف", "عمر", "مازن"]} slots={2} stage={2} line="كبّرها" seedLabel="ابعت" onSeed={() => undefined}
      fresh={1} levels={{ direct: 3, level2: 2 }} progress={{ have: 5, target: 10 }} />);
    expect(screen.getByTestId("club-tree-grew")).toHaveTextContent("شجرتك كبرت! سيف دخل بكودك");
    expect(screen.getAllByTestId("club-friend-new")).toHaveLength(1);
    expect(screen.getAllByTestId("club-friend")).toHaveLength(2);
    expect(screen.getByTestId("club-tree-levels")).toHaveTextContent("3 جم بكودك · 2 جم عن طريق أصحابك");
    expect(screen.getByTestId("club-tree-progress")).toHaveTextContent("5 من 10");
  });
  it("shows no growth moment without new friends", () => {
    render(<GrowTree friends={["سيف"]} slots={1} stage={1} line="كبّرها" seedLabel="ابعت" onSeed={() => undefined} />);
    expect(screen.queryByTestId("club-tree-grew")).toBeNull();
  });
  it("remembers the count on the first look and celebrates only what is new later", () => {
    const first = renderHook(({ d }) => useTreeGrowth(d), { initialProps: { d: 2 as number | null } });
    expect(first.result.current).toBe(0);
    first.unmount();
    const later = renderHook(({ d }) => useTreeGrowth(d), { initialProps: { d: 4 as number | null } });
    expect(later.result.current).toBe(2);
    later.unmount();
    const again = renderHook(({ d }) => useTreeGrowth(d), { initialProps: { d: 4 as number | null } });
    expect(again.result.current).toBe(0);
  });
});
