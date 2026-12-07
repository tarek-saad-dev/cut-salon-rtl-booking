import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { branches } from "@/lib/branches";
import BranchMap from "@/components/branches/BranchMap";
import BranchDetails from "@/components/branches/BranchDetails";

describe("branch identity", () => {
  it("covers each day once, including overnight Friday", () => {
    for (const branch of Object.values(branches)) {
      expect(branch.hours.flatMap(h => [...h.days]).sort()).toEqual(["Friday", "Monday", "Saturday", "Sunday", "Thursday", "Tuesday", "Wednesday"]);
    }
    expect(branches.gleem.hours.find(h => (h.days as readonly string[]).includes("Friday"))).toMatchObject({ opens: "11:30", closes: "01:00" });
    expect(branches.campCaesar.hours[0].closes).toBe("00:00");
  });
  for (const locale of ["ar", "en"] as const) {
    it(`shows ${locale} identity without loading a map`, () => {
      for (const branch of Object.values(branches)) {
        const view = render(<><BranchDetails branch={branch} locale={locale} /><BranchMap branch={branch} locale={locale} /></>);
        expect(screen.getByText(branch.address)).toBeTruthy();
        expect(screen.getByText(branch.addressEn)).toBeTruthy();
        expect(screen.getByText(locale === "ar" ? branch.hoursAr : branch.hoursEn)).toBeTruthy();
        expect(view.container.querySelector("iframe")).toBeNull();
        if (!branch.mapCoordinatesVerified) expect(screen.queryByRole("button")).toBeNull();
        view.unmount();
      }
    });
    it(`loads the named-place ${locale} map only after explicit interaction`, () => {
      const branch = branches.gleem;
      const view = render(<BranchMap branch={branch} locale={locale} />);
      expect(view.container.querySelector("iframe")).toBeNull();
      fireEvent.click(screen.getByRole("button"));
      expect(screen.getByTitle(locale === "ar" ? `خريطة فرع ${branch.name}` : `Map of ${branch.englishName}`).getAttribute("src")).toBe(locale === "en" ? branch.mapEmbed.replaceAll("!1sar!2seg", "!1sen!2seg") : branch.mapEmbed);
      view.unmount();
    });
  }
});

it("matches owner-provided named-place embed, directions and schema coordinates for both branches", () => {
  for (const branch of Object.values(branches)) {
    expect(branch.mapCoordinatesVerified).toBe(true);
    expect(decodeURIComponent(branch.mapEmbed)).toContain(branch.mapPlaceIdentity);
    expect(branch.directions).toContain(branch.mapPlaceIdentity);
    expect(branch.directions).toContain(`!1d${branch.longitude}!2d${branch.latitude}`);
    expect(new URL(branch.mapEmbed).origin).toBe("https://www.google.com");
    expect(new URL(branch.directions).origin).toBe("https://www.google.com");
  }
});
