import { describe, expect, it } from "vitest";
import type { Game, GameStatus, Team } from "@/data/types";
import { gamesOnNight } from "@/lib/slateTeams";
import { mockupNight, nightGames } from "./mockupNight";

function team(id: string): Team {
  return { id, leagueId: "nba", abbr: id.toUpperCase(), city: id, nickname: id, fullName: id, color: "#000000", logoKey: id, venue: null };
}

function game(id: string, date: string, startsAt: string, status: GameStatus = "scheduled", scores: [number, number] | null = null): Game {
  const [away, home] = id.split("-") as [string, string];
  return {
    id,
    leagueId: "nba",
    date,
    startsAt,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: team(away), record: { wins: 0, losses: 0 }, score: scores?.[0] ?? null },
    home: { team: team(home), record: { wins: 0, losses: 0 }, score: scores?.[1] ?? null },
    markets: null,
  };
}

const games = [
  game("lal-bos", "2026-12-12", "2026-12-13T03:30:00.000Z"),
  game("nyk-mia", "2026-12-12", "2026-12-13T00:00:00.000Z"),
  game("den-chi", "2026-12-12", "2026-12-13T00:00:00.000Z"),
  game("sas-okc", "2026-12-13", "2026-12-14T00:00:00.000Z"),
];

describe("mockupNight", () => {
  it("keeps only that night's games, earliest tip first, ties by id, away before home", () => {
    const night = mockupNight("p1", team("bos"), games[0]!, games);
    expect(night.gameId).toBe("lal-bos");
    expect(night.gameDate).toBe("2026-12-12");
    expect(night.games.map((entry) => entry.id)).toEqual(["den-chi", "nyk-mia", "lal-bos"]);
    expect(night.games.map((entry) => [entry.away.team.id, entry.home.team.id])).toEqual([
      ["den", "chi"],
      ["nyk", "mia"],
      ["lal", "bos"],
    ]);
  });

  it("has no night when the club has no saved game", () => {
    expect(mockupNight("p1", team("bos"), null, games)).toEqual({ playerId: "p1", team: team("bos"), gameId: null, gameDate: null, games: [] });
  });

  it("keeps a final's scores and gives a scheduled game no score, never 0", () => {
    const final = game("bos-nyk", "2026-12-10", "2026-12-11T00:30:00.000Z", "final", [110, 104]);
    const scheduled = { ...game("mia-orl", "2026-12-10", "2026-12-11T01:00:00.000Z"), away: { ...game("mia-orl", "", "").away, score: 0 } };
    const night = mockupNight("p1", team("bos"), final, [final, scheduled]);
    expect(night.games[0]?.away.score).toBe(110);
    expect(night.games[0]?.home.score).toBe(104);
    expect(night.games[1]?.away.score).toBeNull();
    expect(night.games[1]?.home.score).toBeNull();
  });
});

describe("nightGames", () => {
  it("keeps the same order as the night, and a score only on a live game or a final", () => {
    const final = game("bos-nyk", "2026-12-10", "2026-12-11T00:30:00.000Z", "final", [110, 104]);
    const later = game("mia-orl", "2026-12-10", "2026-12-11T01:00:00.000Z");
    const otherNight = game("lal-bos", "2026-12-12", "2026-12-13T03:30:00.000Z");
    const rows = nightGames("2026-12-10", [later, otherNight, final]);
    expect(rows.map((entry) => entry.id)).toEqual(gamesOnNight([later, otherNight, final], "2026-12-10").map((entry) => entry.id));
    expect(rows[0]?.away.score).toBe(110);
    expect(rows[1]?.away.score).toBeNull();
    expect(rows[1]?.home.score).toBeNull();
  });

  it("keeps a live score, including 0, and leaves a scheduled 0 out", () => {
    const live = game("mia-bos", "2026-12-25", "2026-12-25T00:30:00.000Z", "live", [24, 0]);
    const scheduled = { ...game("phi-lal", "2026-12-25", "2026-12-25T01:00:00.000Z"), away: { ...game("phi-lal", "", "").away, score: 0 } };
    const rows = nightGames("2026-12-25", [live, scheduled]);
    expect(rows[0]?.away.score).toBe(24);
    expect(rows[0]?.home.score).toBe(0);
    expect(rows[1]?.away.score).toBeNull();
    expect(rows[1]?.home.score).toBeNull();
  });

  it("carries AP rank and Neutral from the game", () => {
    const ranked = {
      ...game("mia-fla", "2026-11-02", "2026-11-02T23:00:00.000Z", "final", [67, 77]),
      away: { ...game("mia-fla", "2026-11-02", "").away, score: 67, rank: 14 },
      home: { ...game("mia-fla", "2026-11-02", "").home, score: 77, rank: 1 },
      neutral: true as const,
    };
    const rows = nightGames("2026-11-02", [ranked]);
    expect(rows[0]?.away.rank).toBe(14);
    expect(rows[0]?.home.rank).toBe(1);
    expect(rows[0]?.neutral).toBe(true);
  });
});
