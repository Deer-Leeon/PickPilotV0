import { describe, expect, it } from "vitest";
import { compareEdgeRows, edgeGap, edgeGapDomain, edgeGapX, edgeHitY, edgeJitter, edgePlotPosition, edgeScore } from "./edgeScore";

describe("edgeScore", () => {
  it("puts an A above an F and leaves an empty log out of the average", () => {
    const top = edgeScore("A", 9, 11, 18, 14);
    const bottom = edgeScore("F", 2, 11, 8, 14);
    expect(top).not.toBeNull();
    expect(bottom).not.toBeNull();
    expect(top ?? 0).toBeGreaterThan(bottom ?? 0);
    expect(edgeScore("A", 9, 11, null, 14)).toBeCloseTo((1 + 9 / 11) / 2);
    expect(edgeScore("A", 0, 0, 10, 10)).toBeNull();
  });
});

describe("edgeGap", () => {
  it("subtracts the line and leaves an empty log out", () => {
    expect(edgeGap(18, 14.5)).toBeCloseTo(3.5);
    expect(edgeGap(null, 14.5)).toBeNull();
    const domain = edgeGapDomain([1.2, 4.5]);
    expect(domain.min).toBeLessThan(0);
    expect(domain.max).toBeGreaterThan(4.5);
    expect(edgeGapX(0, domain)).toBeGreaterThan(edgeGapX(domain.min, domain));
    expect(edgeHitY(0.9)).toBeLessThan(edgeHitY(0.45));
  });
});

describe("edgeJitter", () => {
  it("stays inside the cap and repeats for the same id", () => {
    const once = edgeJitter("anthony-davis");
    expect(edgeJitter("anthony-davis")).toEqual(once);
    expect(Math.abs(once.x)).toBeLessThanOrEqual(1.8);
    expect(Math.abs(once.y)).toBeLessThanOrEqual(1.5);
    expect(edgeJitter("josh-hart")).not.toEqual(once);
  });
});

describe("compareEdgeRows", () => {
  const row = (name: string, rate: number, grade: "A" | "C") => ({ name, line: 10, grade, rate });

  it("opens with the highest hit rate, then the best grade", () => {
    const high = row("Davis", 0.82, "C");
    const low = row("Bench", 0.55, "A");
    expect(compareEdgeRows(high, low, "rate", true)).toBeLessThan(0);
    const better = row("Zed", 0.75, "A");
    const worse = row("Amy", 0.75, "C");
    expect(compareEdgeRows(better, worse, "rate", true)).toBeLessThan(0);
  });
});

describe("edgePlotPosition", () => {
  it("puts a better grade further right and a higher rate further up", () => {
    const low = edgePlotPosition("ada", "C", 6, 11);
    const high = edgePlotPosition("ada", "A", 9, 11);
    expect(low && high && high.x > low.x).toBe(true);
    expect(low && high && high.y < low.y).toBe(true);
    expect(high?.rate).toBeCloseTo(9 / 11);
  });

  it("draws a rate under 50% on the same edge as 50% without changing the rate", () => {
    const under = edgePlotPosition("mia", "D", 2, 11);
    const line = edgePlotPosition("mia", "D", 5, 10);
    expect(under?.y).toBe(line?.y);
    expect(under?.rate).toBeCloseTo(2 / 11);
  });

  it("nudges two players who share a grade and a rate", () => {
    const one = edgePlotPosition("josh-hart", "A", 9, 11);
    const two = edgePlotPosition("ty-jerome", "A", 9, 11);
    expect(one && two && (one.x !== two.x || one.y !== two.y)).toBe(true);
  });

  it("leaves out a sample with no games", () => {
    expect(edgePlotPosition("ada", "A", 0, 0)).toBeNull();
  });
});
