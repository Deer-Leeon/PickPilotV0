import { describe, expect, it } from "vitest";
import { cbbBoxesReady } from "./cbbPull";
import type { SavedCbb } from "./savedCbbLoad";

function save(finals: number, covered: number): SavedCbb {
  const games = Array.from({ length: finals }, (_, index) => ({
    id: String(index + 1),
    date: "2026-11-02",
    startsAt: "2026-11-02T23:00:00.000Z",
    status: "final" as const,
    away: "1",
    home: "2",
    awayScore: 70,
    homeScore: 68,
    awayHalves: null,
    homeHalves: null,
    neutral: null,
  }));
  const logs = Array.from({ length: covered }, (_, index) => ({
    gameId: String(index + 1),
    date: "2026-11-02",
    team: "1",
    playerId: "9",
    name: "A Player",
    position: "G",
    min: 20,
    pts: 10,
    reb: 2,
    ast: 1,
    fg3m: 1,
    fgm: 4,
    fga: 8,
    starter: null,
  }));
  return {
    revision: 1,
    clubs: { season: 2026, clubs: [] },
    teams: [],
    games,
    logs,
    standings: [],
    polls: [],
    odds: [],
    openingOdds: [],
    plays: [],
    teamIds: [],
    gameIds: [],
    playerIds: [],
  };
}

describe("college box coverage", () => {
  it("rejects a save whose date-filtered boxes left most finals empty", () => {
    expect(cbbBoxesReady(save(10, 2))).toBe(false);
  });

  it("accepts a save with a box on most finals", () => {
    expect(cbbBoxesReady(save(10, 8))).toBe(true);
  });
});
