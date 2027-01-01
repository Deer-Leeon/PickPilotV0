import { describe, expect, it } from "vitest";
import type { PlayerResearch } from "@/data/types";
import { chartMarket, chartResearch, chartStat, chartStats, offeredChartStats, splitChartStats } from "./chartMarket";
import { SAMPLE_TATUM } from "./knownGame";
import { addressedStandOuts, playerMarketStandOuts, STUDIO_PLAYER_SHOWS } from "./standOuts/playerMarket";
import { STAT_IDS } from "./stats";

const old: PlayerResearch = SAMPLE_TATUM;
const full: PlayerResearch = { ...old, gameLog: old.gameLog.map((game, index) => ({ ...game, stl: 2, blk: 1, tov: 3, ...(index % 2 ? { q1p: 5 } : {}) })) };

describe("chart market", () => {
  it("offers only what an older file carries", () => {
    expect(chartStats(old)).toHaveLength(8);
    expect(offeredChartStats(old, STAT_IDS)).toHaveLength(8);
    expect(chartStats(full)).toContain("STL");
    expect(chartStats(full)).not.toContain("H1PTS");
    expect(offeredChartStats(full, STAT_IDS)).toEqual(STAT_IDS);
  });

  it("keeps the stat in the address without a line", () => {
    expect(chartStat({ stat: "STL" }, STAT_IDS, "REB")).toBe("STL");
    expect(chartStat({ cat: "AST" }, STAT_IDS, "REB")).toBe("AST");
    expect(chartStat({ stat: "nope" }, STAT_IDS, "REB")).toBe("REB");
    expect(chartStat({}, STAT_IDS, null)).toBe("PTS");
  });

  it("uses the posted line, or a custom one", () => {
    expect(chartMarket(full, "PTS", "3.5")?.prop?.stat).toBe("PTS");
    expect(chartMarket(full, "STL")).toEqual({ stat: "STL", line: 2.5, prop: null, start: 2.5 });
    expect(chartMarket(full, "STL", "4.5")?.line).toBe(4.5);
    expect(chartMarket(full, "DD", "4.5")?.line).toBe(0.5);
    expect(chartMarket(full, "H1PTS")).toBeNull();
  });

  it("leaves out games without the stat", () => {
    expect(chartResearch(full, "Q1PTS").gameLog).toHaveLength(Math.floor(full.gameLog.length / 2));
    expect(splitChartStats(STAT_IDS).main).toEqual(["PTS", "REB", "AST", "3PM"]);
  });
});

describe("stand outs on the new stats", () => {
  const rising = (stat: "STL" | "TOV"): PlayerResearch => ({
    ...full,
    props: [{ ...old.props[0]!, stat, line: 1.5, grade: null }],
    gameLog: full.gameLog.map((game, index) => {
      const value = index >= full.gameLog.length - 5 ? 12 : 2;
      return { ...game, stl: value, tov: value };
    }),
  });
  const ids = (research: PlayerResearch, stat: "STL" | "TOV") => playerMarketStandOuts({ research, stat, window: "season" }, STUDIO_PLAYER_SHOWS).map((item) => item.id);

  it("says nothing on a custom line", () => {
    expect(addressedStandOuts(full, { stat: "STL" }, STAT_IDS, "PTS")).toEqual([]);
    expect(addressedStandOuts(full, {}, STAT_IDS, "PTS")).toEqual(playerMarketStandOuts({ research: full, stat: "PTS", window: "l10" }, STUDIO_PLAYER_SHOWS));
  });

  it("skips form where more is worse", () => {
    expect(ids(rising("STL"), "STL")).toContain("form");
    expect(ids(rising("TOV"), "TOV")).not.toContain("form");
    expect(ids(rising("TOV"), "TOV")).not.toContain("teammate-out");
  });
});
