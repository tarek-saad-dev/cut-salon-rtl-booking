import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CutClubMarketing from "./CutClubMarketing";

describe("CUT CLUB public introduction", () => {
  it.each([
    ["ar", "rtl", "ادخل CUT CLUB", "الكوينز", "القسائم", "المكافآت"],
    ["en", "ltr", "Enter CUT CLUB", "Coins", "Vouchers", "Rewards"],
  ] as const)("presents the %s introduction and member entry", (locale, dir, cta, coins, vouchers, rewards) => {
    const { container } = render(<CutClubMarketing locale={locale} />);
    const section = container.querySelector("section");
    expect(section).toHaveAttribute("lang", locale);
    expect(section).toHaveAttribute("dir", dir);
    expect(within(section!).getByRole("heading", { level: 1, name: /CUT CLUB/i })).toBeInTheDocument();
    for (const name of [coins, vouchers, rewards]) {
      expect(within(section!).getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: cta })).toHaveAttribute("href", "/club");
  });
});
