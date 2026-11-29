import { describe, expect, it } from "vitest";
import { radarRadii, rankRadius } from "./studioRadar";

describe("studio radar radius", () => {
  it("puts rank 1 on the rim and rank 30 at five percent", () => {
    expect(rankRadius(1)).toBe(1);
    expect(rankRadius(30)).toBeCloseTo(0.05);
    expect(rankRadius(15)).toBeCloseTo(1 - (14 / 29) * 0.95);
  });

  it("leaves the polygon out when a rank is missing", () => {
    const ranks = { off: 1, def: 2, pace: 3, threes: 4, reb: 5, tov: Number.NaN };
    expect(radarRadii(ranks)).toBeNull();
    expect(rankRadius(Number.NaN)).toBeNull();
  });
});
