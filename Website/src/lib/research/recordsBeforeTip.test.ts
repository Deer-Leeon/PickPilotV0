import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { withRecordsBefore } from "./recordsBeforeTip";

function team(id: string): Team {
  return { id, leagueId: "cbb", abbr: id.toUpperCase(), city: id, nickname: id, fullName: id, color: "#000", logoKey: id } as Team;
}

function game(date: string, away: string, home: string, status: Game["status"], awayScore: number | null = null, homeScore: number | null = null): Game {
  return {
    id: `${away}-${home}-${date}`,
    leagueId: "cbb",
    date,
    startsAt: `${date}T23:00:00Z`,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: team(away), record: { wins: 9, losses: 9 }, score: awayScore },
    home: { team: team(home), record: { wins: 9, losses: 9 }, score: homeScore },
    markets: null,
  } as Game;
}

describe("withRecordsBefore", () => {
  const games = withRecordsBefore([
    game("2026-11-05", "a", "c", "scheduled"),
    game("2026-11-03", "a", "b", "final", 70, 60),
    game("2026-11-03", "c", "a", "final", 80, 75),
    game("2026-11-04", "b", "c", "postponed"),
    game("2026-11-04", "c", "b", "final", 66, 66),
  ]);

  it("keeps the order and starts a first game at 0-0", () => {
    expect(games.map((row) => row.date)).toEqual(["2026-11-05", "2026-11-03", "2026-11-03", "2026-11-04", "2026-11-04"]);
    expect(games[1]?.away.record).toEqual({ wins: 0, losses: 0 });
    expect(games[1]?.home.record).toEqual({ wins: 0, losses: 0 });
  });

  it("does not count a game on the same night", () => {
    expect(games[2]?.home.record).toEqual({ wins: 0, losses: 0 });
  });

  it("counts earlier finals only, with no loss for a postponed game or a tie", () => {
    expect(games[3]?.away.record).toEqual({ wins: 0, losses: 1 });
    expect(games[3]?.home.record).toEqual({ wins: 1, losses: 0 });
    expect(games[0]?.away.record).toEqual({ wins: 1, losses: 1 });
    expect(games[0]?.home.record).toEqual({ wins: 1, losses: 0 });
  });
});
