import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { conferenceTables } from "./conferenceTable";

const team = (abbr: string): Team => ({
  id: abbr.toLowerCase(),
  leagueId: "nba",
  abbr,
  city: abbr,
  nickname: abbr,
  fullName: abbr,
  color: "#000000",
  logoKey: null,
  venue: null,
});

const game = (date: string, away: string, home: string, awayScore: number | null, homeScore: number | null, status: Game["status"] = "final"): Game => ({
  id: `${away}-${home}-${date}`,
  leagueId: "nba",
  date,
  startsAt: `${date}T00:00:00Z`,
  status,
  network: "",
  venue: { name: "", city: "" },
  away: { team: team(away), record: { wins: 0, losses: 0 }, score: awayScore },
  home: { team: team(home), record: { wins: 0, losses: 0 }, score: homeScore },
  markets: null,
});

const CONFERENCES = { BOS: "East", NYK: "East", MIA: "East", PHI: "East", SAS: "West", LAL: "West" } as const;

describe("conferenceTables", () => {
  const matchup = game("2026-12-10", "NYK", "MIA", null, null, "scheduled");
  const schedule = [
    game("2026-12-01", "BOS", "NYK", 110, 100),
    game("2026-12-02", "MIA", "BOS", 101, 99),
    game("2026-12-03", "NYK", "MIA", 105, 95),
    game("2026-12-04", "BOS", "MIA", 120, 100),
    game("2026-12-05", "NYK", "BOS", 100, 98),
    game("2026-12-06", "SAS", "LAL", 111, 100),
    matchup,
    game("2026-12-12", "NYK", "PHI", 130, 90),
  ];

  it("ranks the conference from finals before the game, with games behind and the streak", () => {
    const [east] = conferenceTables(matchup, schedule, CONFERENCES);
    expect(east?.conference).toBe("East");
    expect(east?.rows.map((row) => [row.team.abbr, row.rank, row.wins, row.losses, row.gamesBehind])).toEqual([
      ["NYK", 1, 2, 1, 0],
      ["BOS", 2, 2, 2, 0.5],
      ["MIA", 3, 1, 2, 1],
      ["PHI", null, null, null, null],
    ]);
    expect(east?.rows[0]?.streak).toEqual({ side: "W", length: 2 });
    expect(east?.rows[1]?.streak).toEqual({ side: "L", length: 1 });
    expect(east?.rows[2]?.streak).toEqual({ side: "L", length: 2 });
    expect(east?.rows[1]?.pct).toBe(0.5);
  });

  it("leaves the game itself and later games out", () => {
    const [east] = conferenceTables(matchup, schedule, CONFERENCES);
    const phi = east?.rows.find((row) => row.team.abbr === "PHI");
    expect(phi).toMatchObject({ rank: null, pct: null, streak: null });
  });

  it("marks only the two clubs in the game", () => {
    const [east] = conferenceTables(matchup, schedule, CONFERENCES);
    expect(east?.rows.filter((row) => row.inGame).map((row) => row.team.abbr)).toEqual(["NYK", "MIA"]);
  });

  it("draws one table for a same-conference game and two for a cross-conference game", () => {
    expect(conferenceTables(matchup, schedule, CONFERENCES)).toHaveLength(1);
    const cross = game("2026-12-10", "SAS", "BOS", null, null, "scheduled");
    const tables = conferenceTables(cross, schedule, CONFERENCES);
    expect(tables.map((table) => table.conference)).toEqual(["West", "East"]);
    expect(tables[0]?.rows.map((row) => [row.team.abbr, row.gamesBehind, row.inGame])).toEqual([
      ["SAS", 0, true],
      ["LAL", 1, false],
    ]);
  });

  it("draws nothing for a club with no saved conference", () => {
    const unknown = game("2026-12-10", "XXX", "YYY", null, null, "scheduled");
    expect(conferenceTables(unknown, schedule, CONFERENCES)).toEqual([]);
  });
});
