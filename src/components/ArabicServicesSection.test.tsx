import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArabicServicesSection from "./ArabicServicesSection";

const mocks = vi.hoisted(() => ({
  lang: "ar" as "ar" | "en",
  catalog: vi.fn(),
}));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => ({ lang: mocks.lang, dir: mocks.lang === "ar" ? "rtl" : "ltr" }) }));
vi.mock("@/context/BranchContext", () => ({ useBranch: () => ({ selectedBranch: { branchCode: "GLEEM" }, branches: [], branchesError: false, isLoadingBranches: false }) }));
vi.mock("@/lib/serviceCatalogApi", () => ({ getServiceCatalog: mocks.catalog }));

const service = (id: number, imageUrl: string | null, isActive = true) => ({ id, nameAr: `خدمة ${id}`, nameEn: `Service ${id}`, price: id * 10, isActive, imageUrl });
const categories = [
  { id: 7, name: "Hair", services: [service(1, "https://example.com/hair.jpg"), service(2, null)] },
  { id: 3, name: "Beard", services: [service(3, null)] },
  { id: 9, name: "Hidden", services: [service(4, null, false)] },
];

beforeEach(() => { mocks.lang = "ar"; mocks.catalog.mockReset(); });

describe("homepage service discovery", () => {
  it.each([ ["ar", "/prices"], ["en", "/en/prices"] ] as const)("links catalog categories and groom in %s without changing order", async (lang, prices) => {
    mocks.lang = lang;
    mocks.catalog.mockResolvedValue(categories);
    render(<ArabicServicesSection />);
    await screen.findByText("Hair");
    const articles = screen.getAllByRole("article");
    expect(articles.map(a => within(a).getByRole("heading").textContent).slice(0, 2)).toEqual(["Hair", "Beard"]);
    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
    expect(within(articles[0]).getByRole("link")).toHaveAttribute("href", `${prices}#category-7`);
    expect(within(articles[1]).getByRole("link")).toHaveAttribute("href", `${prices}#category-3`);
    expect(within(articles[2]).getByRole("link")).toHaveAttribute("href", `${prices}#groom`);
    expect(screen.getByRole("link", { name: lang === "ar" ? "كل الخدمات والأسعار" : "All services and prices" })).toHaveAttribute("href", prices);
    expect(mocks.catalog).toHaveBeenCalledWith("GLEEM");
  });

  it("uses valid active catalog images and falls back when missing or broken", async () => {
    mocks.catalog.mockResolvedValue(categories);
    render(<ArabicServicesSection />);
    await screen.findByText("Hair");
    const image = document.querySelector("img")!;
    expect(image).toHaveAttribute("src", "https://example.com/hair.jpg");
    fireEvent.error(image);
    expect(document.querySelector("img")).not.toBeInTheDocument();
  });

  it("ignores malformed and inactive image URLs", async () => {
    mocks.catalog.mockResolvedValue([{ id: 8, name: "Care", services: [service(1, "javascript:alert(1)"), service(2, "https://example.com/inactive.jpg", false)] }]);
    render(<ArabicServicesSection />);
    await screen.findByText("Care");
    expect(document.querySelector("img")).not.toBeInTheDocument();
  });

  it("keeps navigation available for empty and failed catalogs", async () => {
    mocks.catalog.mockRejectedValueOnce(new Error("network"));
    const { unmount } = render(<ArabicServicesSection />);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "كل الخدمات والأسعار" })).toHaveAttribute("href", "/prices");
    unmount();
    mocks.catalog.mockResolvedValueOnce([]);
    render(<ArabicServicesSection />);
    await waitFor(() => expect(mocks.catalog).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });
});
