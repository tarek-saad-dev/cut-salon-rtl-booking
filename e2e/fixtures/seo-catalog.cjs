// Loaded ONLY by the local Playwright Next server through NODE_OPTIONS.
// No production flags, secrets, sockets, or database. Fixture values are deliberately synthetic.
const { readFileSync } = require("node:fs");
const fixtureOrigin = "https://seo-fixture.invalid";
const originalFetch = globalThis.fetch;
if (process.env.SEO_CATALOG_FIXTURE_MODE_FILE && process.env.NEXT_PUBLIC_BOOKING_API_BASE_URL === fixtureOrigin) {
  const modeFile = process.env.SEO_CATALOG_FIXTURE_MODE_FILE;
  const branches = ["GLEEM", "CAMP_CAESAR"].map(branchCode => ({
    branchCode, branchName: branchCode, shortName: null, address: null, phone: null, timeZone: "Africa/Cairo",
  }));
  const service = (id, nameAr, nameEn, price, isActive = true) => ({
    id, nameAr, nameEn, price, isActive, durationMinutes: 45, bonus: null, imageUrl: null, salesCount: 0, categoryId: 1,
  });
  const protein = service(901, "بروتين اختبار", "Fixture Protein", 731);
  const haircut = service(902, "حلاقة اختبار", "Fixture Haircut", 237);
  const hidden = service(903, "خدمة اختبار غير نشطة", "Inactive Fixture", 999, false);
  const include = { serviceId: haircut.id, nameAr: haircut.nameAr, nameEn: haircut.nameEn, qty: 1, optional: false, durationMinutes: 45 };
  const regular = { packageId: 951, kind: "regular", nameAr: "باقة اختبار عادية", nameEn: "Fixture Regular", price: 431, durationMinutes: 45, includes: [include] };
  const groom = { packageId: 952, kind: "groom", nameAr: "باقة عريس اختبار", nameEn: "Fixture Groom", price: 1739, durationMinutes: 90, includes: [include] };
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json", "x-booking-contract-version": "booking-public-v1" },
  });
  globalThis.fetch = async function (input, init) {
    const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
    const method = (init?.method || input?.method || "GET").toUpperCase();
    if (url.origin !== fixtureOrigin) {
      if (["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) && ["GET", "HEAD"].includes(method)) return originalFetch(input, init);
      throw new Error("SEO fixture forbids outbound fetch: " + url.hostname);
    }
    if (!["GET", "HEAD"].includes(method)) return json({ ok: false }, 405);
    if (readFileSync(modeFile, "utf8").trim() === "offline") return json({ ok: false }, 503);
    if (url.pathname === "/api/public/branches") return json({ ok: true, branches });
    if (url.searchParams.get("branchCode") !== "GLEEM") return json({ ok: false }, 404);
    if (url.pathname === "/api/services/catalog") return json({ ok: true, categories: [{ id: 1, name: "خدمات اختبار", type: "serv", sortOrder: 0, serviceCount: 3, services: [protein, haircut, hidden] }] });
    if (url.pathname === "/api/public/client/packages") {
      const kind = url.searchParams.get("kind");
      return json({ ok: true, currency: "EGP", regular: kind === "groom" ? [] : [regular], groom: kind === "regular" ? [] : [groom] });
    }
    return json({ ok: false }, 404);
  };
}
