import { describe, expect, it } from "vitest";
import { buildBookHref } from "@/lib/book-o2/buildBookHref";
import {
  buildGroomCartModel,
  groomCartToResolvableServices,
  packageBookHref,
  packageStruckPrice,
  parseIdListParam,
} from "@/lib/book-o2/groomHandoff";
import { normalizeApiPackage } from "@/lib/packagesApi";
import { isServiceVisible } from "@/lib/bookingServiceGroups";

const signature = normalizeApiPackage({
  packageId: 2,
  kind: "groom",
  nameEn: "Signature Groom",
  nameAr: "سيجنتشر",
  price: 1500,
  durationMinutes: 110,
  includes: [
    { serviceId: 1049, nameEn: "Advanced Cut", optional: false, listPrice: 250 },
    { serviceId: 10, nameEn: "Beard Styling & Fade", optional: false, listPrice: 100 },
    { serviceId: 22, nameEn: "Hair Oil Treatment", optional: false, listPrice: 120 },
    { serviceId: 32, nameEn: "Face Wax", optional: false, listPrice: 100 },
    { serviceId: 1080, nameEn: "Nose & Ear Wax", optional: false, listPrice: 80 },
    { serviceId: 1081, nameEn: "Groom Final Styling", optional: false, listPrice: 200 },
    { serviceId: 1082, nameEn: "Final Touch", optional: false, listPrice: 150 },
    { serviceId: 12, nameEn: "Deep Skin Care", optional: false, listPrice: 400 },
    { serviceId: 1086, nameEn: "Groom Home Visit — Within the City", optional: true, listPrice: 500 },
  ],
  groom: {},
})!;

describe("buildBookHref groom package params", () => {
  it("carries packageId, addons, and services", () => {
    const href = buildBookHref({
      mode: "nearest",
      packageId: 2,
      addonProIds: [1086],
      serviceIds: [1049, 10, 22, 32, 1080, 1081, 1082, 12, 1086],
    });
    expect(href).toContain("packageId=2");
    expect(href).toContain("addons=1086");
    expect(href).toContain("services=");
    expect(href).toContain("1080");
    expect(href).toContain("1086");
  });
});

describe("Signature + city home visit cart", () => {
  it("keeps package price 1500 + addon 500 = 2000 and does not drop 1080/1081/1082/1086", () => {
    const cart = buildGroomCartModel(signature, [1086]);
    expect(cart.packageId).toBe(2);
    expect(cart.packagePrice).toBe(1500);
    expect(cart.included).toHaveLength(8);
    expect(cart.included.map((i) => i.proId).sort((a, b) => a - b)).toEqual([
      10, 12, 22, 32, 1049, 1080, 1081, 1082,
    ]);
    expect(cart.addons.map((a) => a.proId)).toEqual([1086]);
    expect(cart.addons[0]?.price).toBe(500);
    expect(cart.totalPrice).toBe(2000);
    expect(cart.serviceIds).toEqual(
      expect.arrayContaining([1049, 10, 22, 32, 1080, 1081, 1082, 12, 1086]),
    );
    expect(cart.unresolvedAddonProIds).toEqual([]);
  });

  it("overlays missing catalog IDs as resolvable but not All-Services visible", () => {
    const cart = buildGroomCartModel(signature, [1086]);
    const overlays = groomCartToResolvableServices(cart);
    const missingFromGenericCatalog = [1080, 1081, 1082, 1086];
    for (const id of missingFromGenericCatalog) {
      const row = overlays.find((s) => s.id === id);
      expect(row).toBeTruthy();
      expect(row?.groomContextOnly).toBe(true);
      expect(
        isServiceVisible({
          id: row!.id,
          name: row!.name,
          nameAr: row!.nameAr,
          nameEn: row!.nameEn,
          price: row!.price,
          durationMinutes: row!.durationMinutes,
          categoryName: row!.categoryName,
          isBookableOnline: true,
          groomContextOnly: row!.groomContextOnly,
        }),
      ).toBe(false);
    }
  });

  it("errors on unresolved addon without dropping silently in cart model", () => {
    const cart = buildGroomCartModel(signature, [99999]);
    expect(cart.unresolvedAddonProIds).toEqual([99999]);
    expect(cart.addons).toEqual([]);
    expect(cart.totalPrice).toBe(1500);
  });
});

const october = normalizeApiPackage({
  packageId: 7,
  kind: "regular",
  nameEn: "October Package",
  nameAr: "باكدج أكتوبر",
  price: 333,
  originalPrice: 720,
  durationMinutes: 85,
  includes: [
    { serviceId: 9, nameEn: "Hair Cut", optional: false, listPrice: 200, durationMinutes: 30 },
    { serviceId: 10, nameEn: "Beard Styling & Fade", optional: false, listPrice: 100, durationMinutes: 20 },
    { serviceId: 22, nameEn: "Hair Oil Treatment", optional: false, listPrice: 120, durationMinutes: 5 },
    { serviceId: 29, nameEn: "Classic Skin Care", optional: false, listPrice: 300, durationMinutes: 30 },
  ],
})!;

describe("regular package (October) through the generic package flow", () => {
  it("uses the backend package price and duration, not the sum of list prices", () => {
    const cart = buildGroomCartModel(october, []);
    expect(cart.kind).toBe("regular");
    expect(cart.packageId).toBe(7);
    expect(cart.totalPrice).toBe(333);
    expect(cart.totalDurationMinutes).toBe(85);
    expect(cart.serviceIds).toEqual([9, 10, 22, 29]);
    expect(cart.addons).toEqual([]);
  });

  it("prices included lines at 0 so ala-carte sums never double count", () => {
    const rows = groomCartToResolvableServices(buildGroomCartModel(october, []));
    expect(rows.map((row) => row.price)).toEqual([0, 0, 0, 0]);
    expect(rows.every((row) => row.categoryName === "Package")).toBe(true);
  });

  it("links into /book with packageId and the package services, branch first", () => {
    expect(packageBookHref(october)).toBe("/book?mode=nearest&packageId=7&services=9%2C10%2C22%2C29");
    expect(packageBookHref(october, "CAMP_CAESAR")).toBe(
      "/book?mode=nearest&branch=CAMP_CAESAR&packageId=7&services=9%2C10%2C22%2C29",
    );
  });

  it("keeps groom carts labelled as groom", () => {
    expect(buildGroomCartModel(signature, []).kind).toBe("groom");
  });
});

describe("parseIdListParam", () => {
  it("parses unique positive ids", () => {
    expect(parseIdListParam("1086,1086,10")).toEqual([1086, 10]);
  });
});

describe("package struck price", () => {
  it("strikes nothing when the included services cost less than the package", () => {
    // Signature: 1400 of list prices vs 1500 package price
    expect(buildGroomCartModel(signature, []).packageOriginalPrice).toBeNull();
  });

  it("uses the package's own original price when it is higher", () => {
    expect(packageStruckPrice({ price: 1300, originalPrice: 1650 }, [])).toBe(1650);
    expect(packageStruckPrice({ price: 1300, originalPrice: 1300 }, [{ listPrice: 2000 }])).toBeNull();
  });

  it("falls back to the included list prices, counting quantity", () => {
    expect(
      packageStruckPrice({ price: 500, originalPrice: null }, [
        { listPrice: 200, qty: 2 },
        { listPrice: 250 },
      ]),
    ).toBe(650);
    expect(
      packageStruckPrice({ price: 500, originalPrice: null }, [{ listPrice: 300 }, { listPrice: null }]),
    ).toBeNull();
  });
});
