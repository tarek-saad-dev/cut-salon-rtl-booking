import { describe, expect, it } from "vitest";
import { arabicCategoryLabel, matchesServiceQuery, normalizeSearchText } from "./serviceSearch";

describe("serviceSearch", () => {
  it("folds Arabic letter variants", () => {
    expect(normalizeSearchText("حلاقة  إحترافية")).toBe("حلاقه احترافيه");
  });

  it("matches every word in any order", () => {
    expect(matchesServiceQuery("دقن شعر", ["شعر ودقن", "Haircut & Beard"])).toBe(true);
    expect(matchesServiceQuery("beard", ["شعر ودقن", "Haircut & Beard"])).toBe(true);
    expect(matchesServiceQuery("بروتين", ["شعر ودقن"])).toBe(false);
    expect(matchesServiceQuery("  ", ["anything"])).toBe(true);
  });

  it("gives Arabic names to English-only categories", () => {
    expect(arabicCategoryLabel("Hair Protein")).toBe("بروتين الشعر");
    expect(arabicCategoryLabel("قص الشعر")).toBe("قص الشعر");
    expect(arabicCategoryLabel("Something New")).toBe("Something New");
  });
});
