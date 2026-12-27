import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ClubSoundSettings, ClubSoundToggle } from "./ClubSound";
import { __resetCutSoundsForTests } from "@/lib/sound/cutSounds";

beforeEach(() => { __resetCutSoundsForTests(); window.localStorage.clear(); });
afterEach(() => { delete document.documentElement.dataset.cutSounds; });

describe("CUT CLUB sound switches", () => {
  it("show nothing while CUT CLUB sounds are switched off", () => {
    document.documentElement.dataset.cutSounds = "booking";
    render(<><ClubSoundToggle /><ClubSoundSettings /></>);
    expect(screen.queryByTestId("club-sound-toggle")).toBeNull();
    expect(screen.queryByTestId("club-sound-settings")).toBeNull();
  });
  it("mute from the top button, and the switch in the account tab follows", async () => {
    document.documentElement.dataset.cutSounds = "club booking";
    render(<><ClubSoundToggle /><ClubSoundSettings /></>);
    const top = await screen.findByTestId("club-sound-toggle");
    expect(top.getAttribute("aria-pressed")).toBe("true");
    await act(async () => { fireEvent.click(top); });
    expect(top.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByTestId("club-sound-switch").getAttribute("aria-checked")).toBe("false");
    expect(window.localStorage.getItem("cutclub-sound")).toBe("0");
  });
});
