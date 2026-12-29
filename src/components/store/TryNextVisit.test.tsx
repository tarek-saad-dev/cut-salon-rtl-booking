import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TryNextVisit from "./TryNextVisit";

afterEach(() => vi.unstubAllGlobals());
const answer = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok: status < 300, status, json: async () => body })));

describe("«جرّبه في زيارتك الجاية»", () => {
  it("a member's request is saved", async () => {
    answer(201, { ok: true, trialId: 3, created: true });
    render(<TryNextVisit slug="matte-clay" lang="ar" />);
    fireEvent.click(screen.getByRole("button", { name: "عايز أجرّبه" }));
    expect(await screen.findByText(/حلاقك هيشوف طلبك/)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/club/store/trials", expect.objectContaining({ method: "POST", body: JSON.stringify({ slug: "matte-clay" }) }));
  });
  it("a guest is sent to sign in to CUT CLUB", async () => {
    answer(401, { ok: false, code: "SESSION_REQUIRED" });
    render(<TryNextVisit slug="matte-clay" lang="ar" />);
    fireEvent.click(screen.getByRole("button", { name: "عايز أجرّبه" }));
    expect(await screen.findByRole("link", { name: "ادخل CUT CLUB الأول" })).toHaveAttribute("href", "/club");
  });
});
