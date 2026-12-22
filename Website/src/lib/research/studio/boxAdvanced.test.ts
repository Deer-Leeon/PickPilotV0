import { describe, expect, it } from "vitest";
import { effectiveFgPct, trueShootingPct } from "./boxAdvanced";

describe("effectiveFgPct", () => {
  it("counts each made three as one and a half", () => {
    expect(effectiveFgPct({ fgm: 8, fg3m: 2, fga: 16 })).toBeCloseTo(0.5625);
  });

  it("is null with no shot, or a missing figure", () => {
    expect(effectiveFgPct({ fgm: 0, fg3m: 0, fga: 0 })).toBeNull();
    expect(effectiveFgPct({ fgm: null, fg3m: 1, fga: 4 })).toBeNull();
  });
});

describe("trueShootingPct", () => {
  it("counts points against field goals and free throws", () => {
    expect(trueShootingPct({ pts: 20, fga: 12, fta: 4 })).toBeCloseTo(20 / (2 * (12 + 0.44 * 4)));
  });

  it("is null with nothing to divide by, or a missing figure", () => {
    expect(trueShootingPct({ pts: 0, fga: 0, fta: 0 })).toBeNull();
    expect(trueShootingPct({ pts: null, fga: 4, fta: 2 })).toBeNull();
  });
});
