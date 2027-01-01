import { describe, expect, it } from "vitest";
import { playTypeRanks, unpackPlayRanks, type PlayTypeDefense } from "./playTypeRanks";

/** T0 allows the least, T29 the most. */
const league = (season = 2026, poss = 100, teams = 30): PlayTypeDefense[] =>
  Array.from({ length: teams }, (_, index) => ({ season, team: `T${index}`, playType: "transition" as const, poss, points: 80 + index }));

describe("playTypeRanks", () => {
  it("ranks the fewest points a possession first and leaves the other types empty", () => {
    const ranks = playTypeRanks(league(), 2026);
    expect(unpackPlayRanks(ranks.get("T0"))).toMatchObject({ transition: 1, iso: null });
    expect(unpackPlayRanks(ranks.get("T29")).transition).toBe(30);
  });

  it("compares the rate, not the total", () => {
    const rows = league();
    rows[0] = { ...rows[0]!, poss: 50, points: 60 };
    expect(unpackPlayRanks(playTypeRanks(rows, 2026).get("T0")).transition).toBe(30);
  });

  it("shares the better rank on a tie", () => {
    const rows = league().map((row, index) => (index === 1 ? { ...row, points: 80 } : row));
    const ranks = playTypeRanks(rows, 2026);
    expect([0, 1, 2].map((index) => unpackPlayRanks(ranks.get(`T${index}`)).transition)).toEqual([1, 1, 3]);
  });

  it("ranks nobody until all 30 clubs have enough possessions, and keeps seasons apart", () => {
    expect(playTypeRanks(league(2026, 29), 2026).size).toBe(0);
    expect(playTypeRanks(league(2026, 100, 29), 2026).size).toBe(0);
    expect(playTypeRanks(league(2025), 2026).size).toBe(0);
  });

  it("reads a missing pack as no ranks", () => {
    expect(Object.values(unpackPlayRanks(undefined)).every((rank) => rank === null)).toBe(true);
  });
});
