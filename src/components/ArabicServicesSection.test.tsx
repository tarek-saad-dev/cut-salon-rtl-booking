import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ArabicServicesSection from "./ArabicServicesSection";

const language = vi.hoisted(() => ({ lang: "ar", dir: "rtl" }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("@/context/BranchContext", () => ({ useBranch: () => ({ selectedBranch: { branchCode: "test" }, branches: [], branchesError: null, isLoadingBranches: false }) }));
vi.mock("@/lib/serviceCatalogApi", () => ({ getServiceCatalog: async () => [
  { id: 1, name: "Hair", services: [{ isActive: true, nameEn: "Cut", price: 100 }] },
  { id: 2, name: "Other", nameAr: " خدمات إضافية للشعر ", services: [{ isActive: true, nameEn: "Extra", price: 100 }] },
  { id: 3, name: "Beard", services: [{ isActive: true, nameEn: "Trim", price: 100 }] },
  { id: 4, name: "Another", nameEn: "  ADDITIONAL HAIR SERVICES  ", services: [{ isActive: true, nameEn: "Extra", price: 100 }] },
  { id: 5, name: "Additional Hair Services Plus", services: [{ isActive: true, nameEn: "Care", price: 100 }] },
  { id: 6, name: "Skin", services: [{ isActive: true, nameEn: "Care", price: 100 }] },
  { id: 7, name: "Seventh", services: [{ isActive: true, nameEn: "Care", price: 100 }] },
] }));

describe("homepage service cards", () => {
  it.each(["ar", "en"])("omits only additional hair services from the first six in %s", async lang => {
    language.lang = lang;
    language.dir = lang === "ar" ? "rtl" : "ltr";
    const { container } = render(<ArabicServicesSection />);
    await screen.findByRole("heading", { name: "Hair" });
    const section = container.querySelector("#services")!;
    const headings = within(section).getAllByRole("heading", { level: 3 }).map(node => node.textContent);
    expect(headings.slice(0, -1)).toEqual(["Hair", "Beard", "Additional Hair Services Plus", "Skin"]);
    expect(headings).toHaveLength(5); // four catalog cards and groom
    expect(headings.at(-1)).toBe(lang === "ar" ? "باقات العريس" : "Groom packages");
  });
});
