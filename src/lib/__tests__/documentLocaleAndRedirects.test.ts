import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";
import { localizedRoutes, languageAlternates } from "@/lib/localizedRoutes";

const read = (path: string) => readFileSync(path, "utf8");

describe("document locale and legacy routes", () => {
  it("uses separate root documents for Arabic and English", () => {
    expect(read("src/app/(arabic)/layout.tsx")).toContain('language="ar"');
    expect(read("src/app/en/layout.tsx")).toContain('language="en"');
    const document = read("src/app/RootDocument.tsx");
    expect(document).toContain('lang={language}');
    expect(document).toContain('language === "ar" ? "rtl" : "ltr"');
  });

  it("makes the language alternatives reciprocal", () => {
    for (const [ar, en] of Object.entries(localizedRoutes)) {
      expect(languageAlternates(ar)).toEqual(languageAlternates(en));
    }
  });

  it("redirects only the two legacy branch paths to fixed local destinations", async () => {
    expect(await nextConfig.redirects!()).toEqual([
      { source: "/gleem", destination: "/branches/gleem", permanent: true },
      { source: "/camp-caesar", destination: "/branches/camp-caesar", permanent: true },
    ]);
    expect(read("src/app/(arabic)/booking/layout.tsx")).toContain("index: false");
    expect(read("src/app/(arabic)/booking/page.tsx")).toContain("<h1");
  });
});
