import { describe, expect, it } from "vitest";
import { optimizeImageUrl } from "@/lib/images/optimizeImageUrl";

const base = "https://res.cloudinary.com/demo/image/upload/v1712/barbers/ahmed.jpg";
describe("optimizeImageUrl", () => {
  it("asks Cloudinary for a 2x, auto-format copy", () => {
    expect(optimizeImageUrl(base, 48)).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_96/v1712/barbers/ahmed.jpg");
  });
  it("caps and floors the width", () => {
    expect(optimizeImageUrl(base, 5000)).toContain("w_1600/");
    expect(optimizeImageUrl(base, 4)).toContain("w_32/");
  });
  it("leaves other hosts, transformed URLs and bad input alone", () => {
    expect(optimizeImageUrl("https://images.unsplash.com/x.jpg", 48)).toBe("https://images.unsplash.com/x.jpg");
    const t = "https://res.cloudinary.com/demo/image/upload/w_200,c_fill/v1/a.jpg";
    expect(optimizeImageUrl(t, 48)).toBe(t);
    expect(optimizeImageUrl("not a url", 48)).toBe("not a url");
    expect(optimizeImageUrl(null, 48)).toBeNull();
    expect(optimizeImageUrl("http://res.cloudinary.com/demo/image/upload/a.jpg", 48)).toBe("http://res.cloudinary.com/demo/image/upload/a.jpg");
  });
});
