import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import BookingContactAuth from "../BookingContactAuth";

function Harness({ onContinue }: { onContinue: (v: { name: string; phone: string }) => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <BookingContactAuth ar name={name} phone={phone} phoneReady={/^01[0125]\d{8}$/.test(phone)}
      setName={setName} setPhone={setPhone} planning={false} onContinue={() => onContinue({ name, phone })} />
  );
}
const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });

describe("booking contact step with phone sign-in", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fills a signed-in member's phone and name and moves on by itself", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url === "/api/club/me" ? json({ ok: true, phone: "01001234567", name: "Ahmed Ali", linkStatus: "ACTIVE", maySpend: true }) : json({ ok: false }, 500)));
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);
    await waitFor(() => expect(onContinue).toHaveBeenCalledWith({ name: "Ahmed Ali", phone: "01001234567" }));
    expect(screen.getByText(/مش أنت/)).toBeInTheDocument();
  });

  it("asks a guest for one WhatsApp code and shows nothing about the number before it", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(url);
      if (url === "/api/club/me") return json(calls.filter((c) => c === url).length > 1
        ? { ok: true, phone: "01001234567", name: "Ahmed Ali", linkStatus: "ACTIVE", maySpend: true }
        : { ok: false, code: "SESSION_REQUIRED" });
      if (url === "/api/club/auth/start") {
        expect(JSON.parse(String(init?.body))).toEqual({ phone: "01001234567", purpose: "LOGIN" });
        return json({ ok: true, resendAfterSec: 60 });
      }
      if (url === "/api/club/auth/verify") return json({ ok: true, status: "ACTIVE" });
      return json({ ok: false }, 500);
    }));
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);
    fireEvent.change(await screen.findByLabelText("رقم الموبايل"), { target: { value: "01001234567" } });
    fireEvent.change(screen.getByLabelText("الاسم"), { target: { value: "Guest Name" } });
    fireEvent.click(screen.getByRole("button", { name: /ابعت كود واتساب/ }));
    expect(screen.queryByText("Ahmed Ali")).not.toBeInTheDocument();
    fireEvent.change(await screen.findByLabelText("كود واتساب"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /تأكيد ومتابعة/ }));
    // The typed name stays; a known number only gets a plain welcome.
    await waitFor(() => expect(onContinue).toHaveBeenCalledWith({ name: "Guest Name", phone: "01001234567" }));
    expect(screen.getByText("أهلًا بيك تاني")).toBeInTheDocument();
  });

  it("books without a code when WhatsApp codes are switched off", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url === "/api/club/me" ? json({ ok: false }) : json({ ok: false, code: "CUT_CLUB_NOT_ENABLED" }, 503)));
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);
    fireEvent.change(await screen.findByLabelText("رقم الموبايل"), { target: { value: "01551234567" } });
    fireEvent.change(screen.getByLabelText("الاسم"), { target: { value: "Guest Name" } });
    fireEvent.click(screen.getByRole("button", { name: /ابعت كود واتساب/ }));
    await waitFor(() => expect(onContinue).toHaveBeenCalledWith({ name: "Guest Name", phone: "01551234567" }));
  });
});
