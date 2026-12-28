import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3112";
const canonical = "https://cutsaloon.com";

test.beforeEach(async ({ context }) => {
  // No external network calls and no browser-originated mutations.
  await context.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    return url.origin === origin && ["GET", "HEAD"].includes(req.method())
      ? route.continue()
      : route.abort();
  });
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test("home hero serves one correctly sized asset at " + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    const requested = new Set<string>();
    page.on("request", req => {
      const path = new URL(req.url()).pathname;
      if (/^\/hero(?:[-_].*)?\.(png|webp)$/.test(path)) requested.add(path);
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("الإسكندرية");
    const picture = page.locator("picture").filter({ has: page.locator('img[src="/hero_vertical.png"]') });
    await expect(picture).toHaveCount(1);
    const img = picture.locator("img");
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    const current = await img.evaluate((el: HTMLImageElement) => new URL(el.currentSrc).pathname);
    expect(current).toMatch(viewport.width < 768 ? /^\/hero_vertical-\d+\.webp$/ : /^\/hero-\d+\.webp$/);
    // Wait for page load and allow a browser paint so speculative route prefetch is covered.
    await page.waitForLoadState("load");
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect([...requested]).toEqual([current]);
    await expect(page.locator("img:not([alt])")).toHaveCount(0);
  });

  test("booking uses a single semantic heading at " + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/book", { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-book-shell]")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).not.toBeEmpty();
    const artwork = page.locator(viewport.width < 768 ? '[data-book-artwork="mobile"]' : '[data-book-artwork="desktop"]');
    await expect(artwork).toBeVisible();
    await expect(artwork).toHaveCSS("background-image", new RegExp(viewport.width < 768 ? "hero_vertical-480\\.webp" : "hero_vertical-941\\.webp"));
  });
}

test("branch pages publish real canonical identities and booking links", async ({ page }) => {
  for (const [slug, id, code] of [
    ["gleem", "gleem", "GLEEM"],
    ["camp-caesar", "camp-caesar", "CAMP_CAESAR"],
  ]) {
    const path = "/branches/" + slug;
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical + path);
    await expect(page.locator("h1")).toHaveCount(1);
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const graph = JSON.parse(raw ?? "{}")["@graph"];
    expect(graph.find((n: { "@type": string; url?: string }) => n["@type"] === "WebPage")).toMatchObject({
      url: canonical + path, about: { "@id": canonical + "/#" + id },
    });
    await expect(page.locator('a[href^="/book?"][href*="branch=' + code + '"]').first()).toBeVisible();
  }
});

test("sitemap excludes historical offer and management remains noindex", async ({ page, request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const urls = Array.from((await response.text()).matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  expect(urls.sort()).toEqual(["/", "/book", "/prices", "/cut-club", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom", "/guides", "/guides/barber-prices-alexandria", "/guides/groom-preparation-checklist", "/guides/low-mid-high-fade", "/guides/men-hair-protein", "/en", "/en/prices", "/en/branches/gleem", "/en/branches/camp-caesar", "/en/services", "/en/services/hair-protein", "/en/groom"].map(path => canonical + path).sort());
  for (const path of ["/booking", "/offers/november-protein"]) {
    const pageResponse = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(pageResponse?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
  await expect(page.locator("h1")).toContainText("انتهى عرض");
});

test.describe("first screen without hydration", () => {
  test.use({ javaScriptEnabled: false });
  for (const width of [360, 767, 768, 1280]) {
    test("home heading and booking anchor visible at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("h1")).toContainText("الإسكندرية");
      const link = page.locator('[data-mobile-nav-overlay] a[data-book-now="true"]');
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "/book");
      const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
      expect(JSON.parse(raw ?? "{}")["@graph"]).toBeTruthy();
    });
  }
});

/** Report reproducible local lab observations, not field Web Vitals or timing budgets. */
test.describe("cold mobile first paint diagnostics", () => {
  for (const profile of [
    { kbps: 400, latency: 400, connectionType: "cellular3g" as const },
    { kbps: 128, latency: 800, connectionType: "cellular2g" as const },
  ]) {
    test("reports three fresh navigation samples at " + profile.kbps + " Kbps", async ({ browser }) => {
      test.setTimeout(300_000);
      const samples = [];
      for (let i = 0; i < 3; i++) {
        const context = await browser.newContext({
          viewport: { width: 360, height: 800 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          serviceWorkers: "block",
        });
        try {
          await context.route("**/*", route => {
            const request = route.request();
            return new URL(request.url()).origin === origin && ["GET", "HEAD"].includes(request.method())
              ? route.continue()
              : route.abort();
          });
          const page = await context.newPage();
          const cdp = await context.newCDPSession(page);
          await cdp.send("Network.enable");
          await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
          await cdp.send("Network.emulateNetworkConditions", {
            offline: false,
            latency: profile.latency,
            downloadThroughput: profile.kbps * 1000 / 8,
            uploadThroughput: 64000 / 8,
            connectionType: profile.connectionType,
          });
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
          await cdp.send("DOM.enable");
          const sheets = new Map<string, { sourceURL: string; length: number }>();
          cdp.on("CSS.styleSheetAdded", ({ header }) => sheets.set(header.styleSheetId, { sourceURL: header.sourceURL, length: header.length }));
          await cdp.send("CSS.enable");
          await cdp.send("CSS.startRuleUsageTracking");
          await page.goto(origin + "/", { waitUntil: "commit", timeout: 90_000 });
          // Wait until the actual styled CTA occupies the viewport, not just until HTML exists.
          const result = await page.waitForFunction(() => {
            const link = document.querySelector<HTMLAnchorElement>('[data-mobile-nav-overlay] a[data-book-now="true"]');
            const heading = document.querySelector("h1");
            if (!link || !heading || link.getAttribute("href") !== "/book") return null;
            const style = getComputedStyle(link);
            const rect = link.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            if (!["inline-flex", "flex"].includes(style.display) || style.visibility !== "visible" || Number(style.opacity) < 0.9 ||
                !rect.width || !rect.height || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight ||
                !link.contains(document.elementFromPoint(x, y))) return null;
            const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
            const summarize = (pattern: RegExp) => {
              const matches = resources.filter(resource => pattern.test(new URL(resource.name).pathname));
              return { count: matches.length, transferBytes: matches.reduce((n, resource) => n + resource.transferSize, 0) };
            };
            const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
            return {
              ctaMs: Math.round(performance.now()),
              navigation: navigation ? { responseStartMs: Math.round(navigation.responseStart), responseEndMs: Math.round(navigation.responseEnd), transferBytes: navigation.transferSize, encodedBodyBytes: navigation.encodedBodySize } : null,
              completedCSS: summarize(/\.css$/),
              completedJS: summarize(/\.js$/),
              completedHero: summarize(/^\/hero(?:[-_].*)?\.(webp|png)$/),
            };
          }, undefined, { timeout: 90_000 });
          const sample = await result.jsonValue();
          if (!sample) throw new Error("Missing first-paint observation");
          samples.push(sample);
          const coverage = await cdp.send("CSS.stopRuleUsageTracking");
          const observedRules = coverage.ruleUsage.length;
          const usedRules = coverage.ruleUsage.filter(rule => rule.used).length;
          const usage = [...sheets.entries()]
            .filter(([, sheet]) => /\.css(?:\?|$)/.test(sheet.sourceURL))
            .map(([id, sheet]) => {
              const ranges = coverage.ruleUsage.filter(rule => rule.styleSheetId === id && rule.used)
                .map(rule => [rule.startOffset, rule.endOffset]).sort((a, b) => a[0] - b[0]);
              let used = 0, end = 0;
              for (const [start, stop] of ranges) {
                used += Math.max(0, stop - Math.max(start, end));
                end = Math.max(end, stop);
              }
              return { path: new URL(sheet.sourceURL).pathname, length: sheet.length, usedOffsets: used };
            });
          console.log("CUT_PERF_SAMPLE " + JSON.stringify({ profile, sample: i + 1, ...sample, cssRules: { observedRules, usedRules }, stylesheetUsage: usage }));
        } finally {
          await context.close();
        }
      }
      const timings = samples.map(sample => sample.ctaMs).sort((a, b) => a - b);
      console.log("CUT_PERF_MEDIAN " + JSON.stringify({ profile, cpuSlowdown: 6, medianCtaMs: timings[1] }));
    });
  }
});

test("mobile navigation opens on demand, closes with Escape and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const trigger = page.locator('[data-global-mobile-nav] button[aria-controls="global-mobile-navigation"]');
  const dialog = page.locator("#global-mobile-navigation");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(dialog).toHaveCount(0);
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('a[href="/book"]').first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("public hero assets have bounded cache lifetime while booking stays private", async ({ request }) => {
  for (const path of ["/hero-1280.webp", "/hero-1672.webp", "/hero_vertical-480.webp", "/hero_vertical-941.webp"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^image\/webp/);
    const cache = response.headers()["cache-control"] ?? "";
    expect(cache).toContain("public");
    expect(cache).toMatch(/(?:^|,\s*)max-age=86400(?:,|$)/);
    expect(cache).not.toContain("immutable");
  }
  const booking = await request.get("/book", { maxRedirects: 0 });
  expect(booking.status()).toBe(200);
  expect(booking.headers()["cache-control"]).toContain("no-store");
});

test("booking intent remains available and branch navigation does not require later UI", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/book", { waitUntil: "domcontentloaded" });
  const intent = page.locator('[data-book-step="intent"]');
  await expect(intent.locator("[data-book-intent]")).toHaveCount(3);
  await expect(intent.locator('[data-book-intent="branch"]')).toBeVisible();
  await intent.locator('[data-book-intent="branch"]').click();
  await expect(page).toHaveURL(/mode=branch/);
  await expect(page.locator('[data-book-step="branch"]')).toBeVisible();
  await page.goto("/book?mode=nearest&branch=GLEEM", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-book-step="services"]')).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
});

for (const profile of [{kbps:400, latency:400, connectionType:"cellular3g" as const}, {kbps:128, latency:800, connectionType:"cellular2g" as const}]) {
  test("cold booking entry diagnostics at " + profile.kbps + " Kbps", async ({ browser }) => {
    test.setTimeout(300_000);
    const samples: number[] = [];
    for (let i=0; i<3; i++) {
      const context=await browser.newContext({ viewport:{width:360,height:800}, deviceScaleFactor:2, isMobile:true, hasTouch:true, serviceWorkers:"block" });
      try {
        await context.route("**/*", route => {
          const req=route.request();
          return new URL(req.url()).origin===origin && ["GET","HEAD"].includes(req.method()) ? route.continue() : route.abort();
        });
        const page=await context.newPage();
        const cdp=await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
        await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:profile.latency,downloadThroughput:profile.kbps*1000/8,uploadThroughput:64000/8,connectionType:profile.connectionType});
        await cdp.send("Emulation.setCPUThrottlingRate",{rate:6});
        await page.goto(origin+"/book",{waitUntil:"commit",timeout:90000});
        const result=await page.waitForFunction(()=>{
          const button=document.querySelector<HTMLButtonElement>('[data-book-intent="branch"]');
          if(!button || button.disabled) return null;
          const style=getComputedStyle(button), rect=button.getBoundingClientRect();
          const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
          if(style.display!=="flex" || style.visibility!=="visible" || !rect.width || !rect.height || x<0 || y<0 || x>=innerWidth || y>=innerHeight || !button.contains(document.elementFromPoint(x,y)))return null;
          for(let el:HTMLElement|null=button;el;el=el.parentElement)if(Number(getComputedStyle(el).opacity)<0.9)return null;
          const resources=performance.getEntriesByType("resource") as PerformanceResourceTiming[];
          const transfer=(pattern:RegExp)=>resources.filter(r=>pattern.test(new URL(r.name).pathname)).reduce((sum,r)=>sum+r.transferSize,0);
          return { intentMs:Math.round(performance.now()), completedCssBytes:transfer(/\.css$/), completedJsBytes:transfer(/\.js$/) };
        },undefined,{timeout:90000});
        const sample=await result.jsonValue();
        if(!sample)throw new Error("Missing booking entry observation");
        samples.push(sample.intentMs);
        console.log("CUT_BOOK_PERF_SAMPLE "+JSON.stringify({profile,sample:i+1,...sample}));
      } finally { await context.close(); }
    }
    samples.sort((a,b)=>a-b);
    console.log("CUT_BOOK_PERF_MEDIAN "+JSON.stringify({profile,cpuSlowdown:6,medianIntentMs:samples[1]}));
  });
}

test("mocked booking journey loads service, calendar, slot and review steps and permits editing", async ({ page }) => {
  // Only synthetic responses at the reserved fixture origin. All other external
  // requests and all unmatched non-GET/HEAD requests are blocked, including create.
  const fixtureOrigin = "https://seo-fixture.invalid";
  const service = { id: 902, name: "Fixture Haircut", nameAr: "حلاقة اختبار", nameEn: "Fixture Haircut", price: 237, durationMinutes: 45, categoryName: "Hair", isBookableOnline: true };
  const branch = { branchCode: "GLEEM", branchName: "Fixture Gleem", timeZone: "Africa/Cairo" };
  let availabilityReads = 0;
  let planReads = 0;
  let forbiddenWrites = 0;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (url.origin === origin && ["GET", "HEAD"].includes(method)) return route.continue();
    if (url.origin !== fixtureOrigin) return route.abort();
    const headers = {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": request.headers()["access-control-request-headers"] || "content-type, accept",
      "access-control-expose-headers": "x-booking-contract-version",
      "x-booking-contract-version": "booking-public-v1",
    };
    const respond = (json: object) => route.fulfill({ status: 200, headers, json });
    const path = url.pathname;
    const supported = ["/api/public/booking/v2/bootstrap", "/api/public/booking/v2/availability", "/api/public/booking/plan"];
    if (method === "OPTIONS" && supported.includes(path)) return route.fulfill({ status: 204, headers });
    if (method === "GET" && path === supported[0]) {
      return respond({ ok: true, branches: [branch], services: [service], employees: [{ employeeId: 901, name: "Fixture Barber", branchCodes: ["GLEEM"], serviceIds: [902], isBookableOnline: true }], settings: { allowSpecificBarber: true, allowNearestBarber: true, slotIntervalMinutes: 15, minNoticeMinutes: 0, maxBookingDaysAhead: 14 } });
    }
    if (method === "POST" && path === supported[1]) {
      availabilityReads++;
      const body = request.postDataJSON();
      const from = new Date(body.fromBusinessDate + "T12:00:00Z");
      const to = new Date(body.toBusinessDate + "T12:00:00Z");
      const days = [];
      for (let i = 0; i < 14; i++) {
        const date = new Date(from.getTime() + i * 86400000);
        if (!Number.isFinite(date.getTime()) || date > to) break;
        days.push({ businessDate: date.toISOString().slice(0, 10), branchCode: "GLEEM", employeeId: 901, empName: "Fixture Barber", isAvailable: true, freeRanges: [{ startMin: 540, endMin: 1380 }] });
      }
      return respond({ ok: true, days, slotIntervalMinutes: 15, generatedAtMs: Date.now() });
    }
    if (method === "POST" && path === supported[2]) {
      planReads++;
      const body = request.postDataJSON();
      expect(body.branchCode).toBe("GLEEM");
      expect(body.serviceIds).toEqual([902]);
      expect(body.customer.name).toBe("Fixture Customer");
      expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(body.time).toMatch(/^\d{2}:\d{2}$/);
      return respond({ ok: true, plan: { contractVersion: "booking-plan-v1", branch, barber: { empId: 901, nameAr: "Fixture Barber" }, date: body.date, time: body.time, dayOffset: body.dayOffset ?? 0, services: [{ serviceId: 902, nameAr: service.nameAr, price: 237, durationMinutes: 45 }], totalDurationMinutes: 45, total: 237, planToken: "fixture_only_plan", planFingerprint: "fixture_only_fingerprint" } });
    }
    if (method === "POST") forbiddenWrites++;
    return route.abort();
  });

  await page.goto("/book?mode=nearest&branch=GLEEM", { waitUntil: "domcontentloaded" });
  const services = page.locator('[data-service-step="ready"]');
  await expect(services).toBeVisible();
  const card = services.locator("[data-service-card]").first();
  await expect(card).toBeVisible();
  await card.click();
  await expect(card).toHaveAttribute("data-selected", "true");
  await services.locator("[data-cart-continue]:visible").click();
  const schedule = page.locator('[data-book-step="schedule"]');
  await expect(schedule).toBeVisible();
  // The day strip opens on the first day with times; tapping it again keeps it picked.
  const day = schedule.locator('[data-day-strip] [role="radio"][data-available="true"]').first();
  await expect(day).toBeVisible();
  await day.click();
  await expect(day).toHaveAttribute("aria-checked", "true");
  const slot = page.locator('#book-o2-time-slots button[aria-pressed]:enabled').first();
  await expect(slot).toBeVisible();
  await slot.click();
  const details = page.locator('[data-book-step="details"]');
  await details.locator("#o2-phone").fill("01000000000");
  await details.locator("#o2-name").fill("Fixture Customer");
  await details.getByRole("button", { name: /ابعت كود واتساب|Send WhatsApp code|متابعة للمراجعة|Continue to review/ }).click();
  const review = page.locator('[data-booking-surface="review"]');
  await expect(review).toBeVisible();
  await expect(review.locator('[data-review-row="service"]')).toContainText("حلاقة اختبار");
  await expect(review.locator('[data-review-row="customer"]')).toContainText("Fixture Customer");
  await expect(review.locator('[data-review-row="appointment"]')).toContainText(/[\d٠-٩]{1,2}:[\d٠-٩]{2}/);
  await expect(review).toContainText(/237|٢٣٧/);
  await review.locator('[data-review-row="customer"] button').click();
  await expect(details.locator("#o2-name")).toHaveValue("Fixture Customer");
  await details.getByRole("button", { name: /ابعت كود واتساب|Send WhatsApp code|متابعة للمراجعة|Continue to review/ }).click();
  await expect(review).toBeVisible();
  await review.locator('[data-review-row="appointment"] button').click();
  await expect(schedule).toBeVisible();
  await expect(schedule.locator('[data-day-strip] [role="radio"][aria-checked="true"]')).toBeVisible();
  expect(availabilityReads).toBeGreaterThan(0);
  expect(planReads).toBeGreaterThanOrEqual(2);
  expect(forbiddenWrites).toBe(0);
  // Intentionally never submit a booking.
});


for (const [width, language] of [[320,"ar"],[375,"en"],[390,"ar"],[1440,"en"]] as const) {
  test(`booking category tiles and multi-category cart at ${width} ${language}`, async ({ page }, testInfo) => {
    const fixtureOrigin = "https://seo-fixture.invalid";
    const services = [
      {id:903,name:"Face Mask",nameAr:"ماسك البشرة",nameEn:"Face Mask",price:100,durationMinutes:15,categoryId:"4",categoryName:"Skincare",categoryNameAr:"عناية البشرة",categoryNameEn:"Skincare",categorySortOrder:30,isBookableOnline:true},
      {id:904,name:"Hot Towel",nameAr:"فوطة ساخنة",nameEn:"Hot Towel",price:50,durationMinutes:5,categoryId:"5",categoryName:"Finishing",categoryNameAr:"لمسات نهائية",categoryNameEn:"Finishing",categorySortOrder:40,isBookableOnline:true},
      {id:901,name:"Hair Cut",nameAr:"حلاقة شعر",nameEn:"Hair Cut",price:200,durationMinutes:30,categoryId:"19",categoryName:"Hair Cut",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut",categorySortOrder:10,isBookableOnline:true},
      {id:902,name:"Haircut & Beard",nameAr:"شعر ودقن",nameEn:"Haircut & Beard",price:250,durationMinutes:40,categoryId:"19",categoryName:"Hair Cut",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut",categorySortOrder:10,isBookableOnline:true},
      {id:906,name:"Advanced Cut",nameAr:"قص متقدم",nameEn:"Advanced Cut",price:300,durationMinutes:45,categoryId:"19",categoryName:"Hair Cut",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut",categorySortOrder:10,isBookableOnline:true},
      {id:905,name:"Beard Styling",nameAr:"تهذيب دقن",nameEn:"Beard Styling",price:150,durationMinutes:20,categoryId:"20",categoryName:"Beard" ,categoryNameAr:"اللحية",categoryNameEn:"Beard",categorySortOrder:20,isBookableOnline:true},
    ];
    const forbiddenWrites: string[] = [];
    await page.setViewportSize({width, height: 844});
    await page.addInitScript(lang => localStorage.setItem("cut-salon-lang",lang), language);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      if (url.origin === origin && ["GET","HEAD"].includes(method)) return route.continue();
      if (url.origin !== fixtureOrigin) return route.abort();
      const headers = {"access-control-allow-origin":origin, "access-control-allow-methods":"GET, POST, OPTIONS", "access-control-allow-headers":request.headers()["access-control-request-headers"] || "content-type, accept", "access-control-expose-headers":"x-booking-contract-version","x-booking-contract-version":"booking-public-v1"};
      if (url.pathname === "/api/public/booking/v2/bootstrap") {
        if (method === "OPTIONS") return route.fulfill({status:204,headers});
        if (method === "GET") return route.fulfill({status:200,headers,json:{ok:true,
          branches:[{branchCode:"GLEEM",branchName:"Fixture Gleem",timeZone:"Africa/Cairo"}],
          services, employees:[{employeeId:999,name:"Fixture Barber",branchCodes:["GLEEM"],serviceIds:services.map(s=>s.id),isBookableOnline:true}],
          settings:{allowSpecificBarber:true,allowNearestBarber:true,slotIntervalMinutes:15,minNoticeMinutes:0,maxBookingDaysAhead:14}}});
      }
      // Selecting services can prefetch availability via POST, a read-only API.
      // Fulfill only that exact request against a synthetic fixture; no request
      // reaches Casher and every other mutation attempt is still blocked.
      if (url.pathname === "/api/public/booking/v2/availability") {
        if (method === "OPTIONS") return route.fulfill({status:204,headers});
        if (method === "POST") return route.fulfill({status:200,headers,json:{ok:true,days:[],slotIntervalMinutes:15,generatedAtMs:Date.now()}});
      }
      if (!["GET","HEAD","OPTIONS"].includes(method)) forbiddenWrites.push(method + " " + url.pathname);
      return route.abort();
    });
    await page.goto("/book?mode=nearest&branch=GLEEM", {waitUntil:"domcontentloaded"});
    const step = page.locator('[data-service-step="ready"]');
    await expect(step).toBeVisible();
    await expect(step).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
    const tiles = step.locator("[data-service-filters]");
    await expect(tiles.locator("[data-category-toggle]")).toHaveCount(4);
    const order = await tiles.locator("[data-service-category]").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("data-service-category")));
    expect(order).toEqual(["19","20","4","5"]);
    const bounds = await tiles.locator("[data-category-toggle]").evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,left:r.left,right:r.right,width:r.width,height:r.height}}));
    expect(bounds.every(box=>box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= width)).toBeTruthy();
    expect(Math.abs(bounds[0]!.top-bounds[2]!.top)).toBeLessThan(2);
    expect(bounds[3]!.top).toBeGreaterThan(bounds[2]!.top);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(step.locator('[data-service-card="popular"]')).toHaveCount(2);
    const firstFeatured = step.locator('[data-service-card="popular"]').first();
    await expect(firstFeatured).toContainText(language === "ar" ? "قص متقدم" : "Advanced Cut");
    await expect(step.locator('[data-category-panel="19"]')).toContainText(language === "ar" ? "حلاقة شعر" : "Hair Cut");
    await firstFeatured.click();
    const skin = tiles.locator('[data-service-category="4"] button');
    await skin.focus();
    await skin.press("Enter");
    await expect(skin).toHaveAttribute("aria-expanded","true");
    await expect(tiles.locator('[data-service-category="19"] button')).toHaveAttribute("aria-expanded","false");
    const skinPanel = step.locator('[data-category-panel="4"]');
    await expect(skinPanel).toBeVisible();
    await expect(skinPanel.locator('[data-service-card]')).toHaveCount(1);
    await skinPanel.locator('[data-service-card]').click();
    await expect(step.locator('[data-cart-continue]:visible')).toBeEnabled();
    await expect(step.locator("[data-service-summary]")).toContainText(/400|٤٠٠/);
    const search = step.getByRole("searchbox");
    await search.fill(language === "ar" ? "فوطة" : "Hot Towel");
    await expect(step.locator('[data-service-search-results] [data-service-card]')).toHaveCount(1);
    await step.locator('[data-service-search-results] [data-service-card]').click();
    await step.getByRole("button",{name:language === "ar" ? "امسح البحث" : "Clear search"}).click();
    await expect(skin).toHaveAttribute("aria-expanded","true");
    await expect(step.locator("[data-service-summary]")).toContainText(/450|٤٥٠/);
    await step.locator("[data-services-scroll]").evaluate(node => { node.scrollTop = 0; });
    const shot = await page.screenshot({path:testInfo.outputPath(`booking-${language}-${width}.png`)});
    await testInfo.attach(`booking-${language}-${width}.png`,{body:shot,contentType:"image/png"});
    expect(forbiddenWrites).toEqual([]);
  });
}

test("constrained visitor keeps the campaign announcement without decorative startup", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { effectiveType: "2g", saveData: true } });
  });
  await page.goto("/", { waitUntil: "load" });
  const announcement = page.locator("[data-cut-campaign-bar]");
  await expect(announcement).toBeVisible();
  await expect(announcement).toBeEnabled();
  await page.waitForTimeout(2800);
  await expect(page.locator("[data-campaign-celebration]")).toHaveCount(0);
  await expect(announcement).toBeEnabled();
});

test("capable visitor retains optional decorative animation after load", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { effectiveType: "4g", saveData: false } });
    Object.defineProperty(navigator, "deviceMemory", { configurable: true, value: 8 });
    Object.defineProperty(navigator, "hardwareConcurrency", { configurable: true, value: 8 });
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "load" });
  const celebration = page.locator("[data-campaign-celebration]");
  await expect(celebration).toBeVisible({ timeout: 8000 });
  await expect(celebration).toHaveCSS("position", "fixed");
  await expect(celebration).toHaveCount(0, { timeout: 8000 });
  await expect(page.locator("[data-cut-campaign-bar]")).toBeEnabled();
});

for(const language of ["ar","en"] as const){
 test("quick-nearest CTA shows default quote, supports branch switch and creates only after explicit review "+language,async({page})=>{
  const fixture="https://seo-fixture.invalid";
  const branches=[{branchCode:"GLEEM",branchName:"Fixture Gleem",timeZone:"Africa/Cairo"},{branchCode:"CAMP_CAESAR",branchName:"Fixture Camp Caesar",timeZone:"Africa/Cairo"}];
  const service={id:902,serviceId:902,name:"Hair Cut",nameEn:"Hair Cut",nameAr:"حلاقة شعر",price:237,durationMinutes:30,isBookableOnline:true,bookable:true,categoryId:"19",categoryName:"Hair Cut"};
  const upgrade={...service,id:903,serviceId:903,name:"Advanced Cut",nameEn:"Advanced Cut",nameAr:"قصة احترافية",price:330};
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const date=new Date(Date.parse(today+"T00:00:00Z")+86400000).toISOString().slice(0,10);
  let signedIn=false,planCount=0,createCount=0;const unhandledWrites:string[]=[];
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(lang=>localStorage.setItem("cut-salon-lang",lang),language);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.route("**/*",async route=>{
   const req=route.request(),url=new URL(req.url()),method=req.method(),path=url.pathname;
   if(url.origin===origin){
    if(method==="POST"&&path==="/api/club/booking/quote")return route.fulfill({status:401,json:{ok:false,code:"SESSION_REQUIRED"}});
    if(path==="/api/club/me")return route.fulfill({json:signedIn?{ok:true,phone:"01000000000",name:"Fixture Customer",linkStatus:"ACTIVE",maySpend:false}:{ok:false,code:"SESSION_REQUIRED"}});
    if(method==="POST"&&path==="/api/club/auth/start"){expect(req.postDataJSON()).toMatchObject({phone:"01000000000",purpose:"LOGIN"});return route.fulfill({json:{ok:true}});}
    if(method==="POST"&&path==="/api/club/auth/verify"){expect(req.postDataJSON()).toMatchObject({code:"123456"});signedIn=true;return route.fulfill({json:{ok:true,status:"ACTIVE"}});}
    if(["GET","HEAD"].includes(method))return route.continue();
   }
   if(url.origin===fixture){
    const headers={"access-control-allow-origin":origin,"access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":req.headers()["access-control-request-headers"]||"content-type,accept","access-control-expose-headers":"x-booking-contract-version","x-booking-contract-version":"booking-public-v1"};
    const json=(body:object)=>route.fulfill({status:200,headers,json:body});
    if(method==="OPTIONS")return route.fulfill({status:204,headers});
    if(method==="GET"&&path==="/api/public/booking/v2/bootstrap")return json({ok:true,branches,services:[service,upgrade],employees:[],settings:{allowSpecificBarber:true,allowNearestBarber:true,slotIntervalMinutes:15,minNoticeMinutes:0,maxBookingDaysAhead:14}});
    if(method==="POST"&&path==="/api/public/booking/v2/availability")return json({ok:true,days:[],slotIntervalMinutes:15,generatedAtMs:Date.now()});
    const branch=url.searchParams.get("branchCode");
    if(method==="GET"&&path==="/api/public/booking/config")return json({ok:true,salon:{name:"CUT",timezone:"Africa/Cairo",currency:"EGP",bookingEnabled:true},settings:{allowNearestBarber:true,allowSpecificBarber:true,defaultMode:"nearest",slotIntervalMinutes:15,maxBookingDaysAhead:14,minNoticeMinutes:0}});
    if(method==="GET"&&path==="/api/public/booking/services")return json({ok:true,categories:[{id:"19",name:"Hair Cut",nameAr:"قص الشعر",nameEn:"Hair Cut",sortOrder:10,services:[service,upgrade]}]});
    if(method==="GET"&&["/api/public/booking/available-days","/api/public/booking/available-slots"].includes(path)){
     expect(url.searchParams.get("serviceIds")).toBe("902");expect(url.searchParams.get("mode")).toBe("nearest");
     if(path.endsWith("available-days"))return json({ok:true,days:[{date,available:true}]});
     return json({ok:true,date,slots:[{time:branch==="CAMP_CAESAR"?"11:00":"12:00",dayOffset:0,available:true,durationMinutes:30}]});
    }
    if(method==="POST"&&path==="/api/public/booking/plan"){
     expect(signedIn).toBe(true);planCount++;
     expect(req.postDataJSON()).toMatchObject({branchCode:"GLEEM",date,time:"12:00",dayOffset:0,mode:"nearest",serviceIds:[902],customer:{name:"Fixture Customer",phone:"01000000000"}});
     return json({ok:true,plan:{contractVersion:"booking-plan-v1",branch:branches[0],barber:{empId:901,nameAr:"حلاق اختبار",nameEn:"Fixture Barber"},date,time:"12:00",dayOffset:0,services:[{serviceId:902,nameAr:"حلاقة شعر",nameEn:"Hair Cut",price:260,durationMinutes:35}],totalDurationMinutes:35,total:260,planToken:"fixture_quick_plan",planFingerprint:"fixture_quick_fp"}});
    }
    if(method==="POST"&&path==="/api/public/booking/create"){
     createCount++;
     expect(req.postDataJSON()).toMatchObject({branchCode:"GLEEM",date,time:"12:00",dayOffset:0,mode:"nearest",serviceIds:[902],planToken:"fixture_quick_plan"});
     return json({ok:true,booking:{bookingCode:"BK-QUICKFIXTURE",date,time:"12:00",branch:branches[0],barber:{empId:901,nameAr:"حلاق اختبار",nameEn:"Fixture Barber"},services:[{nameAr:"حلاقة شعر",nameEn:"Hair Cut"}],totalPrice:260,totalDurationMinutes:35}});
    }
   }
   if(!["GET","HEAD","OPTIONS"].includes(method))unhandledWrites.push(method+" "+path);
   return route.abort();
  });
  await page.goto(language==="ar"?"/":"/en",{waitUntil:"domcontentloaded"});
  await expect(page.locator('a[data-book-now="true"]')).toHaveAttribute("href","/book");
  await page.locator('a[href="/book?mode=nearest&quick=1"]').first().click();
  const summary=page.locator("[data-quick-summary]");
  await expect(summary).toContainText("Fixture Camp Caesar");
  await expect(page.locator("[data-testid=book-o2-shell]")).toHaveAttribute("dir",language==="ar"?"rtl":"ltr");
  await expect(summary).toContainText(new Intl.NumberFormat(language==="ar"?"ar-EG":"en-EG").format(237));
  expect(planCount).toBe(0);expect(createCount).toBe(0);
  await summary.locator("[data-quick-branch]").selectOption("GLEEM");
  await expect(summary).toContainText("Fixture Gleem");
  const details=page.locator('[data-book-step="details"]');
  await expect(details.locator("#o2-notes")).toHaveCount(0);
  await details.locator("#o2-phone").fill("01000000000");
  await details.locator("#o2-name").fill("Fixture Customer");
  await details.getByRole("button",{name:/ابعت كود واتساب|Send WhatsApp code/}).click();
  await expect(details.getByRole("textbox",{name:/كود واتساب|WhatsApp code/})).toBeVisible();
  await details.getByRole("textbox",{name:/كود واتساب|WhatsApp code/}).fill("123456");
  await details.getByRole("button",{name:/تأكيد ومتابعة|Confirm and continue/}).click();
  const review=page.locator('[data-booking-surface="review"]');
  await expect(review).toBeVisible();await expect(review).toContainText(new Intl.NumberFormat(language==="ar"?"ar-EG":"en-EG").format(260));
  await expect(review).toContainText(language==="ar"?"تم تحديث السعر أو المدة":"Price or duration updated");
  expect(planCount).toBe(1);expect(createCount).toBe(0);
  await review.getByRole("button",{name:/تأكيد الحجز|Confirm booking/}).evaluate((button:HTMLButtonElement)=>{button.click();button.click();});
  await expect(page).toHaveURL(/\/book\/confirmed/);
  expect(createCount).toBe(1);expect(unhandledWrites).toEqual([]);
 });
}
