import { describe, expect, it } from "vitest";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { lowerTabForTarget } from "./lowerTabs";

describe("lowerTabForTarget", () => {
  it("opens the module that shows a split row or the similar players", () => {
    expect(lowerTabForTarget(standOutTargets.split("zone", "atb3"))).toBe("zones");
    expect(lowerTabForTarget(standOutTargets.split("shot", "pullUp"))).toBe("shots");
    expect(lowerTabForTarget(standOutTargets.split("play", "spotUp"))).toBe("plays");
    expect(lowerTabForTarget(standOutTargets.similar)).toBe("similar");
  });

  it("opens nothing for a target outside the lower modules", () => {
    expect(lowerTabForTarget(standOutTargets.chart)).toBeNull();
    expect(lowerTabForTarget(standOutTargets.filter("dvp"))).toBeNull();
  });
});
