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
    it(`shows ${locale} identity but does not mount unverified maps`, () => {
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
    it(`loads a synthetic verified ${locale} map only after explicit interaction`, () => {
      const branch = {...branches.gleem, mapCoordinatesVerified: true};
      const view = render(<BranchMap branch={branch} locale={locale} />);
      expect(view.container.querySelector("iframe")).toBeNull();
      fireEvent.click(screen.getByRole("button"));
      expect(screen.getByTitle(locale === "ar" ? `خريطة فرع ${branch.name}` : `Map of ${branch.englishName}`).getAttribute("src")).toContain(`${branch.latitude},${branch.longitude}`);
      view.unmount();
    });
  }
});
