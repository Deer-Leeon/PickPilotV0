import { describe, expect, it } from "vitest";
import { benchSplit, formatShare, type BenchLine } from "./mockupBench";

function line(partial: Partial<BenchLine> & Pick<BenchLine, "name">): BenchLine {
  return { min: 20, pts: 8, reb: 3, ast: 2, starter: false, ...partial };
}

describe("benchSplit", () => {
  it("uses the starter flag when it was saved", () => {
    const split = benchSplit([
      line({ name: "A", starter: true, min: 30, pts: 20, reb: 4, ast: 5 }),
      line({ name: "B", starter: true, min: 28, pts: 10, reb: 6, ast: 1 }),
      line({ name: "C", starter: false, min: 12, pts: 6, reb: 2, ast: 1 }),
    ]);
    expect(split?.startersFrom).toBe("flag");
    expect(split?.starters.pts).toBeCloseTo(30 / 36);
    expect(split?.bench.pts).toBeCloseTo(6 / 36);
    expect(split?.names).toEqual([{ name: "C", min: 12 }]);
  });

  it("falls back to the five with the most minutes and says so", () => {
    const split = benchSplit([
      line({ name: "A", starter: null, min: 32 }),
      line({ name: "B", starter: null, min: 30 }),
      line({ name: "C", starter: null, min: 28 }),
      line({ name: "D", starter: null, min: 26 }),
      line({ name: "E", starter: null, min: 24 }),
      line({ name: "F", starter: null, min: 10, pts: 4 }),
    ]);
    expect(split?.startersFrom).toBe("minutes");
    expect(split?.names.map((row) => row.name)).toEqual(["F"]);
  });

  it("leaves a missing minute out of the sample and a missing share blank", () => {
    const split = benchSplit([
      line({ name: "A", starter: true, min: 30, pts: 10 }),
      line({ name: "B", starter: false, min: null, pts: 4 }),
      line({ name: "C", starter: false, min: 8, pts: null }),
    ]);
    expect(split?.names).toEqual([{ name: "C", min: 8 }]);
    expect(split?.bench.pts).toBeNull();
    expect(formatShare(null)).toBeNull();
    expect(formatShare(0.625)).toBe("63%");
  });

  it("returns nothing when nobody played", () => {
    expect(benchSplit([line({ name: "A", min: null })])).toBeNull();
  });
});
