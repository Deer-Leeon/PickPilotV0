import { describe, expect, it } from "vitest";
import { rankBar, scoringEdge } from "./scoringEdge";

describe("scoring edge", () => {
  it("names the team ahead and leaves a tie out", () => {
    expect(scoringEdge(28, 17)).toEqual({ side: "away", margin: 11, share: 28 / 45 });
    expect(scoringEdge(8.5, 23.5)?.side).toBe("home");
    expect(scoringEdge(20, 20)).toBeNull();
    expect(scoringEdge(0, 0)).toBeNull();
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
