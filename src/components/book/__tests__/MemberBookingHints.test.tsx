import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExpectedCoinsLine, RebookCard, VoucherEndingNote } from "../MemberBookingHints";
import { expectedCoins, memberBookingHintsResponse, planRebook, voucherEndsLabel, type MemberBookingHints } from "@/lib/booking/memberHints";
import type { BookingService, PublicBarber } from "@/lib/booking-api/types";

const svc = (id: number, nameAr: string, extra: Partial<BookingService> = {}): BookingService => ({
  id, name: nameAr, nameAr, nameEn: null, price: 180, durationMinutes: 30, categoryName: null, isBookableOnline: true, ...extra,
});
const barber = (id: number, extra: Partial<PublicBarber> = {}): PublicBarber => ({
  id, name: "أحمد", nameAr: "أحمد", nameEn: null, job: null, imageUrl: null, photoUrl: null, bio: null,
  isBookableOnline: true, branches: [{ branchCode: "GLEEM", branchName: "جليم" }], ...extra,
});
const services = [svc(5, "قص شعر"), svc(7, "ذقن"), svc(9, "حمام كريم", { isBookableOnline: false })];
const branches = [{ branchCode: "GLEEM", branchName: "جليم" }, { branchCode: "CAMP", branchName: "كامب شيزار" }];
const hints = (over: Partial<MemberBookingHints> = {}): MemberBookingHints => ({
  ok: true,
  lastVisit: { visitDate: "2026-12-20", branchCode: "GLEEM", empId: 4, serviceIds: [5, 7, 9, 99] },
  expiringVouchers: [],
  ...over,
});

describe("planRebook", () => {
  it("keeps only services still bookable online, with the same barber and branch", () => {
    const p = planRebook(hints().lastVisit, { services, barbers: [barber(4)], branches });
    expect(p?.serviceIds).toEqual([5, 7]);
    expect(p?.serviceNames).toEqual(["قص شعر", "ذقن"]);
    expect(p?.barber?.id).toBe(4);
    expect(p?.branchCode).toBe("GLEEM");
    expect(p?.branchName).toBe("جليم");
  });
  it("books the branch's nearest slot when the barber is gone or can't do the services", () => {
    expect(planRebook(hints().lastVisit, { services, barbers: [], branches })?.barber).toBeNull();
    const p = planRebook(hints().lastVisit, { services, barbers: [barber(4, { serviceIds: [5] })], branches });
    expect(p?.barber).toBeNull();
    expect(p?.branchCode).toBe("GLEEM");
  });
  it("offers nothing when no service or no place can be booked", () => {
    expect(planRebook({ visitDate: "", branchCode: "GLEEM", empId: null, serviceIds: [99] }, { services, barbers: [], branches })).toBeNull();
    expect(planRebook({ visitDate: "", branchCode: "OLD", empId: null, serviceIds: [5] }, { services, barbers: [], branches })).toBeNull();
    expect(planRebook(null, { services, barbers: [], branches })).toBeNull();
  });
});

describe("voucherEndsLabel", () => {
  it("says when the voucher ends in plain words", () => {
    expect(voucherEndsLabel(0)).toBe("بتخلص النهارده");
    expect(voucherEndsLabel(1)).toBe("بتخلص بكرة");
    expect(voucherEndsLabel(2)).toBe("بتخلص بعد يومين");
    expect(voucherEndsLabel(5)).toBe("بتخلص بعد 5 أيام");
  });
});

describe("hints contract", () => {
  it("refuses anything outside the expected shape", () => {
    expect(memberBookingHintsResponse.safeParse(hints()).success).toBe(true);
    expect(memberBookingHintsResponse.safeParse({ ...hints(), extra: 1 }).success).toBe(false);
    expect(memberBookingHintsResponse.safeParse({ ...hints(), expiringVouchers: [{ id: "x", title: "a", serviceId: 1, expiresAt: "", daysLeft: 1 }] }).success).toBe(false);
  });
});

describe("booking page hints", () => {
  it("rebooks the last visit in one tap", () => {
    const onRebook = vi.fn();
    render(<RebookCard ar hints={hints()} services={services} barbers={[barber(4)]} branches={branches} onRebook={onRebook} />);
    expect(screen.getByText("احجز زي آخر مرة")).toBeTruthy();
    expect(screen.getByText(/قص شعر \+ ذقن · مع أحمد في جليم/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(onRebook).toHaveBeenCalledWith(expect.objectContaining({ serviceIds: [5, 7], branchCode: "GLEEM" }));
  });
  it("shows nothing for a guest", () => {
    const { container } = render(<RebookCard ar hints={null} services={services} barbers={[]} branches={branches} onRebook={() => {}} />);
    expect(container.innerHTML).toBe("");
  });
  it("reminds about a voucher that ends soon and adds its service", () => {
    const onAdd = vi.fn();
    const h = hints({ expiringVouchers: [{ id: "11", title: "خصم 20% قص", serviceId: 5, expiresAt: "2026-12-28T00:00:00.000Z", daysLeft: 2 }] });
    render(<VoucherEndingNote ar hints={h} services={services} selectedIds={[]} onAdd={onAdd} />);
    expect(screen.getByText(/قسيمتك «خصم 20% قص» بتخلص بعد يومين/)).toBeTruthy();
    fireEvent.click(screen.getByText("ضيف الخدمة"));
    expect(onAdd).toHaveBeenCalledWith(5);
  });
  it("hides the add button once the service is picked", () => {
    const h = hints({ expiringVouchers: [{ id: "11", title: "خصم", serviceId: 5, expiresAt: "x", daysLeft: 1 }] });
    render(<VoucherEndingNote ar hints={h} services={services} selectedIds={[5]} onAdd={() => {}} />);
    expect(screen.queryByText("ضيف الخدمة")).toBeNull();
  });
});


describe("expected coins, the cashier's rule", () => {
  it("gives one coin per full 10 EGP, times the tier, rounded down", () => {
    expect(expectedCoins(180)).toBe(18);
    expect(expectedCoins(185.5)).toBe(18);
    expect(expectedCoins(180, 1.1)).toBe(19);
    expect(expectedCoins(100, 1.1)).toBe(11);
    expect(expectedCoins(250, 1.3)).toBe(32);
    expect(expectedCoins(9)).toBe(0);
    expect(expectedCoins(0)).toBe(0);
    expect(expectedCoins(180, 7)).toBe(18);
  });
  it("shows the line under the total, at x1 for a visitor", () => {
    render(<ExpectedCoinsLine ar amount={250} hints={null} />);
    expect(screen.getByText("هتكسب حوالي 25 كوينز في CUT CLUB من الزيارة دي")).toBeTruthy();
  });
  it("uses the member's tier multiplier", () => {
    render(<ExpectedCoinsLine ar amount={250} hints={hints({ coinMultiplier: 1.2 })} />);
    expect(screen.getByText(/حوالي 30 كوينز/)).toBeTruthy();
  });
  it("shows nothing for a free visit", () => {
    const { container } = render(<ExpectedCoinsLine ar amount={0} hints={null} />);
    expect(container.innerHTML).toBe("");
  });
});
