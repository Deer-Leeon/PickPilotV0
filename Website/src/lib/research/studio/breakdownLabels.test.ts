import { describe, expect, it } from "vitest";
import { standOutTargets } from "../standOuts/targets";
import { breakdownForTarget, splitName } from "./breakdownLabels";

describe("breakdownForTarget", () => {
  it("opens the breakdown view that lists a stand-out's split", () => {
    expect(breakdownForTarget(standOutTargets.split("zone", "rim"))).toBe("zones");
    expect(breakdownForTarget(standOutTargets.split("shot", "pullUp"))).toBe("shots");
    expect(breakdownForTarget(standOutTargets.split("play", "iso"))).toBe("plays");
    expect(breakdownForTarget(standOutTargets.similar)).toBe("similar");
  });

  it("leaves the breakdown alone for anything it does not show", () => {
    expect(breakdownForTarget(standOutTargets.chart)).toBeNull();
    expect(breakdownForTarget(standOutTargets.defense)).toBeNull();
  });
});

describe("splitName", () => {
  it("names a split as the breakdown does", () => {
    expect(splitName("zone", "atb3")).toBe("Above the Break 3");
    expect(splitName("shot", "catchShoot")).toBe("Catch and shoot");
    expect(splitName("play", "pnrHandler")).toBe("Pick and roll handler");
  });
});
