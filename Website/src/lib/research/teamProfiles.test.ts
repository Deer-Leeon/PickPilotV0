import { describe, expect, it } from "vitest";
import { teamProfiles, type ProfileAverage } from "./teamProfiles";

function average(team: string, category: string, type: string, stats: Record<string, number>): ProfileAverage {
  return { season: 2026, team, category, type, stats };
}

describe("team profiles", () => {
  const base = { reb: 44, ast: 26, fg_pct: 0.47, fg3_pct: 0.36, fg3m: 12, tov: 13 };
  const allowed = (stats: Record<string, number>) => Object.fromEntries(Object.entries(stats).map(([key, value]) => [`opp_${key}`, value]));
  const averages = ["BOS", "ATL"].flatMap((team, index) => [
    average(team, "general", "base", { ...base, pts: 120 - index * 10 }),
    average(team, "general", "opponent", allowed({ ...base, pts: 100 + index * 10 })),
    average(team, "general", "advanced", { off_rating: 118 - index, def_rating: 108 + index, pace: 101 - index }),
  ]);

  it("ranks the higher scoring team first and stores a percentage, not a fraction", () => {
    const profiles = teamProfiles(averages, [], []);
    expect(profiles.get("BOS")?.season.offense.pts).toMatchObject({ value: 120, rank: 1 });
    expect(profiles.get("ATL")?.season.offense.pts.rank).toBe(2);
    expect(profiles.get("BOS")?.season.offense.fgPct.value).toBe(47);
    expect(profiles.get("BOS")?.season.defense.pts).toMatchObject({ value: 100, rank: 1 });
    expect(profiles.get("BOS")?.season.radar.pace).toBe(1);
  });

  it("uses a game's middle pace and drops a zero or a blown-up one", () => {
    const profiles = teamProfiles(averages, [
      { season: 2026, date: "2026-12-01", team: "BOS", away: "BOS", home: "ATL", min: 30, pts: 20, reb: 8, ast: 4, fgm: 8, fga: 16, fg3m: 2, fg3a: 6, tov: 2 },
      { season: 2026, date: "2026-12-01", team: "ATL", away: "BOS", home: "ATL", min: 30, pts: 18, reb: 7, ast: 3, fgm: 7, fga: 15, fg3m: 1, fg3a: 5, tov: 3 },
    ], [
      { date: "2026-12-01", team: "BOS", pace: 0 },
      { date: "2026-12-01", team: "BOS", pace: 99 },
      { date: "2026-12-01", team: "BOS", pace: 1800 },
      { date: "2026-12-01", team: "ATL", pace: 99 },
    ]);
    expect(profiles.get("BOS")?.l3.offense.pace.value).toBe(99);
  });

  it("leaves a team out when the season line has no pace", () => {
    const profiles = teamProfiles(averages.filter((row) => row.type !== "advanced"), [], []);
    expect(profiles.size).toBe(0);
  });
});
