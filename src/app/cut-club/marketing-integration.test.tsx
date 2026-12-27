import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageProvider, useLanguage } from "@/context/LanguageContext";
import CutClubPage from "./page";

vi.mock("@/components/club/CutClubMemberGateway", () => ({
  default: ({ privateMode }: { privateMode: boolean }) => <div data-testid="gateway">{String(privateMode)}</div>,
}));

function LanguageSwitch() {
  const { setLang } = useLanguage();
  return <button onClick={() => setLang("en")}>English</button>;
}

describe("CUT CLUB public route", () => {
  it("shows the introduction in the selected language and retains the public gateway", () => {
    localStorage.clear();
    render(<LanguageProvider><LanguageSwitch /><CutClubPage /></LanguageProvider>);
    expect(screen.getByRole("heading", { name: "زياراتك مع CUT CLUB" })).toBeInTheDocument();
    expect(screen.getByTestId("gateway")).toHaveTextContent("false");
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("heading", { name: "Your visits with CUT CLUB" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enter CUT CLUB" })).toHaveAttribute("href", "/club");
    expect(screen.getByTestId("gateway")).toHaveTextContent("false");
  });
});
