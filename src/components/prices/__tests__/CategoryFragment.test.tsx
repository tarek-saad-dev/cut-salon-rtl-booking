import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import PricesClient from "../PricesClient";
import type { ServiceCatalogCategory } from "@/lib/serviceCatalogApi";

const catalog = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/context/BranchContext", () => ({ useBranch: () => ({ selectedBranch: { branchCode: "PUBLIC_A" } }) }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => ({ lang: "en" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/serviceCatalogApi", () => ({ getServiceCatalog: catalog.load }));
vi.mock("@/lib/packagesApi", () => ({ getPackages: async () => [], getGroomExperience: async () => ({ currency: "EGP", packages: [] }) }));

const category: ServiceCatalogCategory = {
  id: 7, name: "Hair", type: "serv", sortOrder: 1, serviceCount: 1,
  services: [{ id: 1, nameEn: "Cut", nameAr: null, price: 100, bonus: null, durationMinutes: 30, imageUrl: null, isActive: true, salesCount: 0, categoryId: 7 }],
};

const originalScroll = Element.prototype.scrollIntoView;
afterEach(() => { window.history.replaceState(null, "", "/"); Element.prototype.scrollIntoView = originalScroll; });

it("scrolls to the requested category when the catalog arrives after navigation", async () => {
  window.history.replaceState(null, "", "/prices#category-7");
  let resolveCatalog!: (categories: ServiceCatalogCategory[]) => void;
  catalog.load.mockReturnValue(new Promise<ServiceCatalogCategory[]>(resolve => { resolveCatalog = resolve; }));
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><PricesClient /></QueryClientProvider>);
  expect(screen.queryByRole("heading", { name: "Hair" })).not.toBeInTheDocument();
  await act(async () => { resolveCatalog([category]); });
  const section = (await screen.findByRole("heading", { name: "Hair" })).closest("section");
  await waitFor(() => expect(scroll).toHaveBeenCalled());
  expect(scroll.mock.instances[0]).toBe(section);
});
