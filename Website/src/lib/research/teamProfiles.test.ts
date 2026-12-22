import { describe, expect, it } from "vitest";
import { teamBoxLines, teamProfiles, type ProfileAverage, type ProfileLog, type ProfilePace } from "./teamProfiles";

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

  const dates = (count: number) => Array.from({ length: count }, (_, index) => `2026-11-${String(index + 1).padStart(2, "0")}`);
  const game = (date: string, bosPts: number): ProfileLog[] => [
    { season: 2026, date, team: "BOS", away: "BOS", home: "ATL", min: 30, pts: bosPts, reb: 8, ast: 4, fgm: 8, fga: 16, fg3m: 2, fg3a: 6, tov: 2 },
    { season: 2026, date, team: "ATL", away: "BOS", home: "ATL", min: 30, pts: 18, reb: 7, ast: 3, fgm: 7, fga: 15, fg3m: 1, fg3a: 5, tov: 3 },
  ];
  const pace = (date: string): ProfilePace[] => [
    { date, team: "BOS", pace: 0 },
    { date, team: "BOS", pace: 99 },
    { date, team: "BOS", pace: 1800 },
    { date, team: "ATL", pace: 99 },
  ];

  it("uses a game's middle pace and drops a zero or a blown-up one", () => {
    const profiles = teamProfiles(averages, dates(3).flatMap((date) => game(date, 20)), dates(3).flatMap(pace));
    expect(profiles.get("BOS")?.l3?.offense.pace.value).toBe(99);
  });

  it("builds L10 and L20 from the latest games, and leaves a window out below its size", () => {
    const logs = dates(12).flatMap((date, index) => game(date, index < 2 ? 40 : 20));
    const profiles = teamProfiles(averages, logs, []);
    expect(profiles.get("BOS")?.l10?.offense.pts.value).toBe(20);
    expect(profiles.get("BOS")?.l20).toBeNull();
    expect(teamProfiles(averages, dates(20).flatMap((date) => game(date, 20)), []).get("BOS")?.l20?.offense.pts.value).toBe(20);
  });

  it("never fills a short window with the season line", () => {
    const profiles = teamProfiles(averages, [], []);
    expect(profiles.get("BOS")?.l3).toBeNull();
    expect(profiles.get("BOS")?.l5).toBeNull();
    expect(profiles.get("BOS")?.season.offense.pts.value).toBe(120);
  });

  it("ranks a window only among the clubs that have it", () => {
    const extra: ProfileLog[] = [
      { season: 2026, date: "2026-11-05", team: "BOS", away: "BOS", home: "CHA", min: 30, pts: 10, reb: 8, ast: 4, fgm: 8, fga: 16, fg3m: 2, fg3a: 6, tov: 2 },
      { season: 2026, date: "2026-11-05", team: "CHA", away: "BOS", home: "CHA", min: 30, pts: 30, reb: 8, ast: 4, fgm: 8, fga: 16, fg3m: 2, fg3a: 6, tov: 2 },
    ];
    const profiles = teamProfiles(averages, [...dates(4).flatMap((date) => game(date, 12)), ...extra], []);
    expect(profiles.get("ATL")?.l5).toBeNull();
    expect(profiles.get("ATL")?.l3?.offense.pts.rank).toBe(1);
    expect(profiles.get("BOS")?.l5?.offense.pts).toMatchObject({ value: 11.6, rank: 1 });
  });

  it("takes last season's line and ranks for the prior sample, and is null when it is not saved", () => {
    const prior = ["BOS", "ATL"].flatMap((team, index) => [
      { ...average(team, "general", "base", { ...base, pts: 100 + index * 10 }), season: 2025 },
      { ...average(team, "general", "opponent", allowed({ ...base, pts: 105 })), season: 2025 },
      { ...average(team, "general", "advanced", { off_rating: 110, def_rating: 110, pace: 98 }), season: 2025 },
    ]);
    const profiles = teamProfiles([...averages, ...prior], [], []);
    expect(profiles.get("ATL")?.prior?.offense.pts).toMatchObject({ value: 110, rank: 1 });
    expect(profiles.get("BOS")?.prior?.offense.pts.rank).toBe(2);
    expect(teamProfiles(averages, [], []).get("BOS")?.prior).toBeNull();
  });

  it("sums points, rebounds and assists even when the shooting line is missing", () => {
    const lines = teamBoxLines(
      [
        { season: 2026, date: "2026-12-01", team: "BOS", away: "BOS", home: "ATL", min: 30, pts: 20, reb: 8, ast: 4, fgm: null, fga: null, fg3m: null, fg3a: null, tov: null },
        { season: 2026, date: "2026-12-01", team: "BOS", away: "BOS", home: "ATL", min: 0, pts: 15, reb: 5, ast: 3, fgm: 5, fga: 10, fg3m: 1, fg3a: 4, tov: 1 },
        { season: 2026, date: "2026-12-01", team: "ATL", away: "BOS", home: "ATL", min: 28, pts: 18, reb: 7, ast: 3, fgm: null, fga: null, fg3m: null, fg3a: null, tov: null },
      ],
      2026,
    );
    expect(lines).toEqual([
      { date: "2026-12-01", teamId: "bos", opponentId: "atl", pts: 20, reb: 8, ast: 4 },
      { date: "2026-12-01", teamId: "atl", opponentId: "bos", pts: 18, reb: 7, ast: 3 },
    ]);
  });

  it("leaves a team out when the season line has no pace", () => {
    const profiles = teamProfiles(averages.filter((row) => row.type !== "advanced"), [], []);
    expect(profiles.size).toBe(0);
  });
});
