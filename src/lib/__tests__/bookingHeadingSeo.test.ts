import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("booking heading and image semantics", () => {
  it("keeps exactly one semantic shell heading independent of responsive hero copies", () => {
    const chrome = read("src/components/book/BookFlowChrome.tsx");
    expect(chrome.match(/<h1\b/g)).toHaveLength(1);
    expect(chrome).toContain('<h1 className="sr-only">{heroTitle');
    expect(chrome).not.toMatch(/src="\/hero_vertical[^"]*"/);
    expect(chrome).toContain("url('/hero_vertical-480.webp')");
    expect(chrome).toContain("url('/hero_vertical-941.webp')");
    for (const file of ["BookO2Client", "BookBranchesClient"]) {
      expect(read("src/components/book/" + file + ".tsx")).not.toMatch(/<(?:motion\.)?h1\b/);
    }
  });
  it("keeps a single H1 on /book: the loading shell has text but no second heading", () => {
    const page = read("src/app/book/page.tsx");
    expect(page).not.toMatch(/<h1\b/);
    expect(page).toContain('<p className="sr-only">احجز حلاقك في الإسكندرية</p>');
  });
  it("keeps descriptive barber photo alt text and async decoding", () => {
    const photo = read("src/components/BarberPhoto.tsx");
    expect(photo).toContain("alt={name}");
    expect(photo).toContain('decoding="async"');
  });
});
