import { describe, expect, it } from "vitest";
import { boxStats, CORE_STATS, formatStatValue, getStatValue, hasForm, inMenuOrder, STAT_FAMILIES, STAT_IDS, statGames, statGroups, statValues, sumStat, type BoxScoreStats } from "./stats";

const box: BoxScoreStats = { pts: 20, reb: 11, ast: 7, threes: 2, stl: 2, blk: 1, tov: 3, fta: 5, pf: 2, q1p: 6, q1r: 3, q1a: 2, h1p: 11 };
const bare: BoxScoreStats = { pts: 20, reb: 11, ast: 7, threes: 2, fta: null, pf: null };

describe("stats", () => {
  it("gives every stat a value from a full row and none from a missing one", () => {
    for (const stat of STAT_IDS) {
      expect(getStatValue(box, stat), stat).not.toBeNull();
      expect(STAT_FAMILIES[stat].words.length, stat).toBeGreaterThan(0);
      if (!CORE_STATS.some((core) => core === stat)) expect(getStatValue(bare, stat), stat).toBeNull();
    }
  });

  it("counts all five stats for double-doubles and triple-doubles", () => {
    expect(getStatValue({ ...box, reb: 2, blk: 10 }, "DD")).toBe(1);
    expect(getStatValue({ ...box, stl: 10 }, "TD")).toBe(1);
    expect(getStatValue(box, "TD")).toBe(0);
  });

  it("adds fantasy in tenths", () => {
    expect(getStatValue(box, "FSPP")).toBe(49.7);
    expect(getStatValue(box, "FSUD")).toBe(49.7);
    expect(getStatValue({ ...box, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0 }, "FSPP")).toBe(-3);
  });

  it("drops games without a value", () => {
    expect(statValues([box, bare], "STL")).toEqual([2]);
    expect(statGames([box, bare], "Q1PTS")).toEqual([box]);
    expect(boxStats(bare)).toEqual({ pts: 20, reb: 11, ast: 7, threes: 2 });
  });

  it("groups, orders and finds sums", () => {
    expect(statGroups(STAT_IDS).map((group) => group.label)).toEqual(["Main", "Combos", "Defense", "Fantasy", "Periods"]);
    expect(statGroups(["STL"]).map((group) => group.id)).toEqual(["defense"]);
    expect(inMenuOrder(["STL", "PTS"])).toEqual(["PTS", "STL"]);
    expect(sumStat(["blk", "stl"])).toBe("SB");
    expect(sumStat(["pts", "threes"])).toBeNull();
    expect([hasForm("TOV"), hasForm("PF"), hasForm("DD"), hasForm("STL")]).toEqual([false, false, false, true]);
    expect(formatStatValue(35.15)).toBe("35.15");
  });
});
