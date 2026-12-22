import { describe, expect, it } from "vitest";
import { ringArcs } from "./ring";

describe("ringArcs", () => {
  it("fills the circle less one gap per arc", () => {
    const arcs = ringArcs([25, 75], 100, 2);
    expect(arcs).toEqual([
      { start: 0, length: 23 },
      { start: 25, length: 73 },
    ]);
    expect(arcs.reduce((sum, arc) => sum + arc.length, 0)).toBe(96);
  });

  it("reads shares as parts of their sum", () => {
    expect(ringArcs([0.4, 0.6], 200, 0).map((arc) => arc.length)).toEqual([80, 120]);
  });

  it("measures rounded percents against 100 when told to", () => {
    expect(ringArcs([60, 39], 100, 0, 100).map((arc) => arc.length)).toEqual([60, 39]);
  });

  it("keeps the whole circle for a lone slice", () => {
    expect(ringArcs([100], 100, 2)).toEqual([{ start: 0, length: 100 }]);
  });

  it("draws nothing when there is nothing to share", () => {
    expect(ringArcs([0, 0], 100, 2)).toEqual([
      { start: 0, length: 0 },
      { start: 0, length: 0 },
    ]);
  });
});
