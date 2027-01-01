import { describe, expect, it } from "vitest";
import { enteringValueRankWindows, enteringValueRanks, packFilterRanks, rankBefore, unpackFilterRanks } from "./oppFilterRanks";

function nights(count: number, team: string, value: number, start = 1): { date: string; team: string; value: number }[] {
  return Array.from({ length: count }, (_, index) => ({ date: `2026-11-${String(start + index).padStart(2, "0")}`, team, value }));
}

describe("enteringValueRanks", () => {
  it("ranks the lower value first once five earlier games exist", () => {
    const rows = [
      ...nights(5, "BOS", 100),
      ...nights(5, "NYK", 110),
      ...Array.from({ length: 13 }, (_, index) => nights(5, `T${index}`, 105 + index)).flat(),
      { date: "2026-11-10", team: "BOS", value: 90 },
      { date: "2026-11-10", team: "NYK", value: 120 },
    ];
    const ranks = enteringValueRanks(rows);
    expect(ranks.get("2026-11-10|BOS")).toBe(1);
    expect(ranks.get("2026-11-10|NYK")).toBe(7);
    expect(ranks.get("2026-11-01|BOS")).toBeUndefined();
  });

  it("packs and unpacks a rank, and reads a missing pack as empty", () => {
    const packed = packFilterRanks({ defRtg: 1, pace: 30, pullUp: null, fg3a: 4, fta: 5, atb3: 6, mid: 7, paint: 8, ra: 9 });
    expect(unpackFilterRanks(packed)).toEqual({ defRtg: 1, pace: 30, pullUp: null, fg3a: 4, fta: 5, atb3: 6, mid: 7, paint: 8, ra: 9 });
    expect(unpackFilterRanks(undefined).defRtg).toBeNull();
  });

  it("ranks tonight from games already played", () => {
    const rows = [
      ...nights(5, "BOS", 100),
      ...nights(5, "NYK", 110),
      ...Array.from({ length: 13 }, (_, index) => nights(5, `T${index}`, 105 + index)).flat(),
    ];
    expect(rankBefore(rows, "2026-11-10", "BOS")).toBe(1);
    expect(rankBefore(rows, "2026-11-03", "BOS")).toBeNull();
  });

  it("ranks L5 from the last five earlier games and leaves a short window unranked", () => {
    const rows = [
      ...nights(6, "BOS", 80),
      ...nights(6, "NYK", 120),
      ...Array.from({ length: 13 }, (_, index) => nights(6, `T${index}`, 90 + index)).flat(),
      { date: "2026-11-07", team: "BOS", value: 200 },
      { date: "2026-11-07", team: "NYK", value: 70 },
    ];
    const ranks = enteringValueRanks(rows, 5, 15, 5);
    expect(ranks.get("2026-11-05|BOS")).toBeUndefined();
    expect(ranks.get("2026-11-06|BOS")).toBe(1);
    expect(rankBefore(rows, "2026-11-07", "BOS", 5, 15, 5)).toBe(1);
    expect(rankBefore(rows, "2026-11-04", "BOS", 5, 15, 5)).toBeNull();
    const windows = enteringValueRankWindows(rows);
    expect(windows.l5.get("2026-11-06|BOS")).toBe(1);
    expect(windows.all.get("2026-11-06|BOS")).toBe(enteringValueRanks(rows).get("2026-11-06|BOS"));
  });
});

describe("ranks entering a night with no figure", () => {
  const clubs = Array.from({ length: 16 }, (_, index) => `T${index}`);
  const nights = Array.from({ length: 5 }, (_, day) => clubs.map((team, index) => ({ date: `2026-11-0${day + 1}`, team, value: index }))).flat();

  it("still ranks a club from its earlier nights", () => {
    const games = clubs.map((team) => ({ date: "2026-11-08", team }));
    const own = clubs.slice(1).map((team) => ({ date: "2026-11-08", team, value: 0 }));
    expect(enteringValueRankWindows([...nights, ...own], games).all.get("2026-11-08|T0")).toBe(1);
    expect(enteringValueRankWindows([...nights, ...own]).all.has("2026-11-08|T0")).toBe(false);
  });

  it("shares a rank when two averages are the same figure", () => {
    const tied = nights.map((night, index) => (night.team === "T1" ? { ...night, value: [0.1, 0.2, 0.3, 0.4, 0.5][Math.floor(index / 16)]! } : night.team === "T2" ? { ...night, value: [0.5, 0.4, 0.3, 0.2, 0.1][Math.floor(index / 16)]! } : night));
    const ranks = enteringValueRankWindows(tied, clubs.map((team) => ({ date: "2026-11-08", team }))).all;
    expect(ranks.get("2026-11-08|T1")).toBe(ranks.get("2026-11-08|T2"));
  });
});
