import { describe, expect, it } from "vitest";
import { divergingEdge, rankBar, scoringEdge, startingFiveEdge } from "./scoringEdge";

describe("scoring edge", () => {
  it("names the team ahead and leaves a tie out", () => {
    expect(scoringEdge(28, 17)).toEqual({ side: "away", margin: 11, share: 28 / 45 });
    expect(scoringEdge(8.5, 23.5)?.side).toBe("home");
    expect(scoringEdge(20, 20)).toBeNull();
    expect(scoringEdge(0, 0)).toBeNull();
  });
});

describe("diverging edge", () => {
  it("grows toward the higher value, and toward the lower turnover", () => {
    expect(divergingEdge(20, 25)).toEqual({ side: "home", fill: 0.2 });
    expect(divergingEdge(12, 15, true)).toEqual({ side: "away", fill: 3 / 15 });
    expect(divergingEdge(14, 12, true)?.side).toBe("home");
    expect(divergingEdge(10, 10)).toBeNull();
    expect(divergingEdge(0, 0)).toBeNull();
  });
});

describe("rank bar", () => {
  it("grows toward the better rank and keeps a near-tie as a tick", () => {
    expect(rankBar(8, 7)).toEqual({ side: "home", width: 8 });
    expect(rankBar(27, 15)).toEqual({ side: "home", width: (12 / 28) * 100 });
    expect(rankBar(1, 9)).toEqual({ side: "away", width: (8 / 28) * 100 });
    expect(rankBar(3, 8)?.side).toBe("away");
    expect(rankBar(5, 5)).toBeNull();
  });
});

describe("starting five edge", () => {
  it("sums the starters and scales each position against the largest lead", () => {
    const summary = startingFiveEdge([
      { position: "PG", away: 30, home: 20 },
      { position: "SG", away: 10, home: 10 },
      { position: "C", away: 8, home: 14 },
    ]);
    expect(summary.awayTotal).toBe(48);
    expect(summary.homeTotal).toBe(44);
    expect(summary.net).toEqual({ side: "away", margin: 4 });
    expect(summary.segments[0]).toEqual({ position: "PG", side: "away", margin: 10, intensity: 1 });
    expect(summary.segments[1]).toEqual({ position: "SG", side: null, margin: 0, intensity: 0 });
    expect(summary.segments[2]).toEqual({ position: "C", side: "home", margin: 6, intensity: 0.6 });
  });

  it("leaves the net badge off a tied total", () => {
    expect(startingFiveEdge([{ position: "PG", away: 10, home: 10 }]).net).toBeNull();
  });
});
