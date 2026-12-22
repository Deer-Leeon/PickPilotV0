import { describe, expect, it } from "vitest";
import type { LiveTeamTotals } from "./mockupLive";
import { TEAM_STATS_SHOWN, teamStatRows } from "./teamStatRows";

function totals(team: string, over: Partial<LiveTeamTotals> = {}): LiveTeamTotals {
  return {
    team,
    pts: 100,
    fgm: 36,
    fga: 80,
    fg3m: 12,
    fg3a: 30,
    ftm: 16,
    fta: 20,
    reb: 44,
    oreb: 10,
    dreb: 34,
    ast: 24,
    stl: 7,
    blk: 5,
    tov: 12,
    pf: 18,
    ...over,
  };
}

const row = (rows: ReturnType<typeof teamStatRows>, label: string) => rows.find((entry) => entry.label === label)!;

describe("teamStatRows", () => {
  it("words each figure as made-attempted, a percentage or a count, in reading order", () => {
    const rows = teamStatRows(totals("BOS"), totals("NYK"));
    expect(rows.map((entry) => entry.label)).toEqual(["FG", "FG%", "3PT", "3P%", "FT", "FT%", "OREB", "DREB", "REB", "AST", "STL", "BLK", "TOV", "PF"]);
    expect(row(rows, "FG")).toMatchObject({ away: "36-80", home: "36-80" });
    expect(row(rows, "FG%")).toMatchObject({ away: "45.0%", home: "45.0%" });
    expect(row(rows, "REB")).toMatchObject({ away: "44", home: "44" });
  });

  it("gives a count and a rate to the club with more", () => {
    const rows = teamStatRows(totals("BOS", { reb: 48, fgm: 40 }), totals("NYK", { reb: 40, fgm: 34 }));
    expect(row(rows, "REB").leader).toBe("away");
    expect(row(rows, "FG%").leader).toBe("away");
    expect(row(rows, "FG").leader).toBe("away");
  });

  it("gives turnovers and fouls to the club with fewer", () => {
    const rows = teamStatRows(totals("BOS", { tov: 9, pf: 22 }), totals("NYK", { tov: 14, pf: 17 }));
    expect(row(rows, "TOV").leader).toBe("away");
    expect(row(rows, "PF").leader).toBe("home");
  });

  it("names no leader on a tie or when a figure is missing", () => {
    const rows = teamStatRows(totals("BOS", { ast: null }), totals("NYK"));
    expect(row(rows, "REB").leader).toBeNull();
    expect(row(rows, "AST").leader).toBeNull();
  });

  it("reads a missing figure as a dash, never zero", () => {
    const rows = teamStatRows(totals("BOS", { fgm: null, stl: null, fga: 0 }), totals("NYK"));
    expect(row(rows, "FG").away).toBe("—");
    expect(row(rows, "FG%").away).toBe("—");
    expect(row(rows, "STL").away).toBe("—");
  });

  it("shows six rows before the rest fold", () => {
    expect(TEAM_STATS_SHOWN).toBe(6);
  });
});
