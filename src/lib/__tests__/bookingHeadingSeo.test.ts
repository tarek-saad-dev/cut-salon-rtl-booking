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
  it("provides a meaningful heading while the public booking shell loads", () => {
    expect(read("src/app/(arabic)/book/page.tsx")).toContain('<h1 className="sr-only">احجز حلاقك في الإسكندرية</h1>');
  });
  it("keeps descriptive barber photo alt text and async decoding", () => {
    const photo = read("src/components/BarberPhoto.tsx");
    expect(photo).toContain("alt={name}");
    expect(photo).toContain('decoding="async"');
  });
});
