import { describe, expect, it } from "vitest";
import { compactDerivativeLabel, trendHitLabel } from "./altLineLabel";

describe("alt line labels", () => {
  it("shortens the posted half and quarter titles and keeps the price", () => {
    expect(compactDerivativeLabel({ market: "h1_spread", title: "BOS 1st Half -2.5", price: -110 })).toBe("BOS 1H -2.5 -110");
    expect(compactDerivativeLabel({ market: "q1_total", title: "1st Quarter Over 56.5", price: -108 })).toBe("1Q O 56.5 -108");
    expect(compactDerivativeLabel({ market: "q1_total", title: "1st Quarter Under 56.5", price: -108 })).toBe("1Q U 56.5 -108");
  });

  it("prints the stored trend as a hit rate and skips an empty sample", () => {
    expect(trendHitLabel({ wins: 9, losses: 3, label: "1H ATS" })).toBe("75% 1H ATS");
    expect(trendHitLabel({ wins: 8, losses: 4, label: "1Q O/U" })).toBe("67% 1Q O/U");
    expect(trendHitLabel({ wins: 0, losses: 0, label: "1H ATS" })).toBeNull();
  });
});
