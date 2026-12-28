import { describe, expect, it, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import CutClubStoryRing, { STORY_SRC } from "./CutClubStory";

describe("CUT CLUB story ring", () => {
  beforeEach(() => window.localStorage.clear());

  it("opens the stories over the page and remembers they were watched", () => {
    render(<CutClubStoryRing />);
    expect(screen.getByText("إزاي CUT CLUB بيشتغل؟")).toBeTruthy();
    fireEvent.click(screen.getByTestId("cut-club-story-ring"));
    const overlay = screen.getByTestId("cut-club-story-overlay");
    expect(overlay.querySelector("iframe")?.getAttribute("src")).toBe(STORY_SRC);
    expect(window.localStorage.getItem("cutclub-story-seen-v1")).toBe("1");
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("closes on the stories' own close message from the same site, and on Escape", () => {
    render(<CutClubStoryRing />);
    fireEvent.click(screen.getByTestId("cut-club-story-ring"));
    act(() => { window.dispatchEvent(new MessageEvent("message", { data: { type: "cutclub-story-close" }, origin: "https://evil.example" })); });
    expect(screen.queryByTestId("cut-club-story-overlay")).toBeTruthy();
    act(() => { window.dispatchEvent(new MessageEvent("message", { data: { type: "cutclub-story-close" }, origin: window.location.origin })); });
    expect(screen.queryByTestId("cut-club-story-overlay")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    fireEvent.click(screen.getByTestId("cut-club-story-ring"));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("cut-club-story-overlay")).toBeNull();
  });
});

import { LanguageProvider } from '@/context/LanguageContext';
it('opens the English animated story when the site language is English', () => {
  render(<LanguageProvider routeLanguage='en'><CutClubStoryRing/></LanguageProvider>);
  fireEvent.click(screen.getByTestId('cut-club-story-ring'));
  expect(screen.getByTestId('cut-club-story-overlay').querySelector('iframe')).toHaveAttribute('src','/cut-club-story-en.html?embed=1');
});
