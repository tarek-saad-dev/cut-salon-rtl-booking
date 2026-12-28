import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Artists from "@/components/artists/Artists";
import { artistProfileMetadata } from "@/lib/artistProfile";

vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: (fn: unknown) => fn }));

vi.mock("@/lib/booking-api", async (original) => ({
  ...(await original<typeof import("@/lib/booking-api")>()),
  listGlobalBarbers: async () => ({ data: [{ id: 12, name: "Ali", nameEn: "Ali", nameAr: "علي", branches: [{ branchCode: "GLEEM" }], isBookableOnline: true }] }),
  listPublicBranches: async () => ({ data: [{ branchCode: "GLEEM", branchName: "Gleem" }] }),
}));

describe("artist profile discovery", () => {
  it("includes the artist name and localized canonical URLs in metadata", async () => {
    const metadata = await artistProfileMetadata("12", "en");
    expect(metadata.title).toEqual({ absolute: "Ali | CUT Salon" });
    expect(metadata.alternates).toEqual({ canonical: "/en/artists/12", languages: { "ar-EG": "/artists/12", en: "/en/artists/12", "x-default": "/artists/12" } });
  });
  it("renders the supplied artist identity in initial HTML", () => {
    const html = renderToStaticMarkup(<Artists lang="en" empId="12" initialData={{ barbers: [{ id: 12, name: "Ali", nameEn: "Ali", nameAr: "علي", job: null, imageUrl: null, photoUrl: null, bio: null, branches: [], isBookableOnline: true }], branches: [] }} />);
    expect(html).toContain("Ali");
    expect(html).not.toContain("Loading artists");
  });
  it("does not index unavailable profiles", async () => {
    expect((await artistProfileMetadata("999", "ar")).robots).toEqual({ index: false, follow: true });
  });
});
