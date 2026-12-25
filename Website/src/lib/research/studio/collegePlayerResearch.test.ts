import { describe, expect, it } from "vitest";
import { collegeChartLog, collegeHitRate, collegeStatValues } from "./collegePlayerResearch";
import type { CollegePlayerLogGame } from "./collegePlayers";

const game = (pts: number | null, reb: number | null = 3): CollegePlayerLogGame => ({
  id: "g",
  date: "2026-12-19",
  opponentAbbr: "OAK",
  isHome: true,
  min: 30,
  pts,
  reb,
  ast: 8,
  fg3m: 1,
  fgm: 5,
  fga: 10,
  starter: true,
});

describe("college chart adapter", () => {
  it("leaves a blank figure out of that stat, and never as zero", () => {
    const log = [game(14), game(null), game(18)];
    expect(collegeStatValues(log, "PTS")).toEqual([14, 18]);
    expect(collegeHitRate(log, "PTS", 16.5).total).toBe(2);
    expect(collegeHitRate(log, "PTS", 16.5).hits).toBe(1);
    expect(collegeChartLog(log).map((row) => row.pts)).toEqual([14, 18]);
    expect(collegeChartLog(log).every((row) => row.threes === row.fg3m)).toBe(true);
    expect(collegeChartLog([{ ...game(14), opponentLogoKey: "cbb:127" }])[0]?.opponentLogoKey).toBe("cbb:127");
  });
});
