import { describe, expect, it } from "vitest";
import { SAMPLE_TATUM } from "./knownGame";
import { DEFENSE_STATS, defenseRank, packDefense, rankFor, researchForStat, statDefense, type DefenseRow } from "./statDefense";

const limits = { minGames: 1, minTeams: 2 };
const night = (date: string, a: number, b: number): DefenseRow[] => [
  { date, away: "AAA", home: "BBB", team: "AAA", position: "G", box: { pts: 10, reb: a, ast: 1, threes: 0 } },
  { date, away: "AAA", home: "BBB", team: "BBB", position: "G", box: { pts: 10, reb: b, ast: 1, threes: 0 } },
];

describe("stat defense", () => {
  it("packs one rank a stat", () => {
    const packed = packDefense([30, null, 7]);
    expect(defenseRank(packed, "REB")).toBe(30);
    expect(defenseRank(packed, "AST")).toBeNull();
    expect(defenseRank(packed, "3PM")).toBe(7);
    expect(defenseRank(packed, "PTS")).toBeUndefined();
    const fantasy = packDefense(DEFENSE_STATS.map((stat) => (stat === "FSPP" ? 12 : null)));
    expect(defenseRank(fantasy, "FSUD")).toBe(12);
  });

  it("ranks from earlier games only, with 1 allowing the least", () => {
    const ranks = statDefense([...night("2026-11-01", 9, 2), ...night("2026-11-02", 0, 20)], "guards", limits);
    expect(ranks.get("2026-11-01|AAA")).toBeUndefined();
    expect(defenseRank(ranks.get("2026-11-02|AAA"), "REB")).toBe(1);
    expect(defenseRank(ranks.get("2026-11-02|BBB"), "REB")).toBe(2);
    expect(defenseRank(ranks.get("2026-11-02|BBB"), "STL")).toBeNull();
  });

  it("puts the stat's rank in place of the points rank", () => {
    const { upcoming } = SAMPLE_TATUM;
    expect(researchForStat(SAMPLE_TATUM, "REB")).toBe(SAMPLE_TATUM);
    expect(rankFor(upcoming, "REB")).toBe(upcoming.oppRanks.dvp);
    const ranked = { ...SAMPLE_TATUM, upcoming: { ...upcoming, def: packDefense([4]) }, gameLog: [{ ...SAMPLE_TATUM.gameLog[0]!, def: packDefense([9]) }, SAMPLE_TATUM.gameLog[1]!] };
    const view = researchForStat(ranked, "REB");
    expect(view.upcoming.oppRanks.dvp).toBe(4);
    expect(view.gameLog.map((game) => game.oppRanks.dvp)).toEqual([9, null]);
  });

  it("puts the windowed stat rank in place of the windowed points rank", () => {
    const { upcoming } = SAMPLE_TATUM;
    const ranked = {
      ...SAMPLE_TATUM,
      upcoming: { ...upcoming, def: packDefense([4]), rankWindows: { l5: { dvp: 20, def: packDefense([3]) }, l10: { dvp: 18, def: packDefense([6]) }, l15: { dvp: 16, def: packDefense([8]) } } },
      gameLog: [{ ...SAMPLE_TATUM.gameLog[0]!, def: packDefense([9]), rankWindows: { l5: { dvp: 11, def: packDefense([2]) }, l10: { dvp: 12 }, l15: { dvp: 13, def: packDefense([7]) } } }, SAMPLE_TATUM.gameLog[1]!],
    };
    const view = researchForStat(ranked, "REB");
    expect(view.upcoming.rankWindows?.l5.dvp).toBe(3);
    expect(view.gameLog[0]?.rankWindows?.l5.dvp).toBe(2);
    expect(view.gameLog[0]?.rankWindows?.l10.dvp).toBeNull();
  });
});
