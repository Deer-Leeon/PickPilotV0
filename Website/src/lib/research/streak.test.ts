import { describe, expect, it } from "vitest";
import { streakOf } from "./streak";

describe("streakOf", () => {
  it("counts the run at the front", () => {
    expect(streakOf(["W", "W", "L", "W"])).toEqual({ side: "W", length: 2 });
    expect(streakOf(["L", "L", "L"])).toEqual({ side: "L", length: 3 });
  });

  it("stops at a missing result", () => {
    expect(streakOf(["W", null, "W"])).toEqual({ side: "W", length: 1 });
  });

  it("has no streak without a result at the front", () => {
    expect(streakOf([])).toBeNull();
    expect(streakOf([null, "W"])).toBeNull();
  });
});
