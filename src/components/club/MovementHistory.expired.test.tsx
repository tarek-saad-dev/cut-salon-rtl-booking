import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import MovementHistory, { EXPIRED_MOVEMENT_TITLE, isExpiredMovement } from "./MovementHistory";

afterEach(cleanup);

describe("expired points in the coins history", () => {
  it("shows the 90-day expiry row greyed, and normal rows as before", () => {
    render(<MovementHistory initial={[
      { id: "1", title: EXPIRED_MOVEMENT_TITLE, occurredAtLabel: "2026-12-25", coinsDelta: -265 },
      { id: "2", title: "نقاط من زيارة", occurredAtLabel: "2026-12-20", coinsDelta: 25 },
    ]} />);
    const expired = screen.getByText(EXPIRED_MOVEMENT_TITLE).closest("li")!;
    expect(expired).toHaveAttribute("data-expired", "true");
    expect(expired).toHaveTextContent("90 يوم من غير زيارة");
    expect(screen.getByText("نقاط من زيارة").closest("li")).not.toHaveAttribute("data-expired");
  });

  it("matches only the cashier's expiry title", () => {
    expect(isExpiredMovement({ title: "نقاط انتهت صلاحيتها" })).toBe(true);
    expect(isExpiredMovement({ title: "خصم نقاط" })).toBe(false);
  });
});
