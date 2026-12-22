import { describe, expect, it } from "vitest";
import { clubBenchDepth, indexBenchGames } from "./realBenchLoad";
import type { SavedLineup, SavedPlayerGame } from "./realGoat";
import lineups from "./real-lineups.json";
import logs from "./real-player-games.json";

function row(date: string, playerId: number, min: number | null, pts: number): SavedPlayerGame {
  return { season: 2026, date, away: "BOS", home: "ATL", team: "BOS", playerId, name: `P${playerId}`, position: "G", min, pts, reb: 0, ast: 0 } as SavedPlayerGame;
}

function lineup(date: string): SavedLineup {
  return {
    date,
    away: "BOS",
    home: "ATL",
    source: "actual",
    lineupStatus: "confirmed",
    awayPlayers: [1, 2, 3, 4, 5, 6].map((playerId) => ({ playerId, name: `P${playerId}`, position: "G", starter: playerId <= 5 })),
    homePlayers: [],
  };
}

function night(date: string, benchPts: number): SavedPlayerGame[] {
  return [...[1, 2, 3, 4, 5].map((id) => row(date, id, 36, 20)), row(date, 6, 60, benchPts)];
}

describe("clubBenchDepth", () => {
  const index = indexBenchGames(
    [lineup("2026-11-01"), lineup("2026-11-03"), lineup("2026-11-05")],
    [...night("2026-11-01", 10), ...night("2026-11-03", 20), ...night("2026-11-05", 90)],
  );

  it("marks the saved lineup's starters and counts only games before the date", () => {
    expect(clubBenchDepth(index, "BOS", "2026-11-05").season).toEqual({ games: 2, starterMinShare: 0.75, starters: { min: 180, pts: 100 }, bench: { min: 60, pts: 15 } });
    expect(clubBenchDepth(index, "BOS", "2026-11-01").season).toBeNull();
  });

  it("leaves out a game with no saved lineup, and a club with no games", () => {
    const unsaved = indexBenchGames([], night("2026-11-01", 10));
    expect(clubBenchDepth(unsaved, "BOS", "2026-12-01")).toEqual({ l10: null, season: null });
    expect(clubBenchDepth(index, "ATL", "2026-12-01")).toEqual({ l10: null, season: null });
  });

  it("gives every club a season and a last 10 from the saved files", () => {
    const saved = indexBenchGames(lineups as SavedLineup[], logs as SavedPlayerGame[]);
    for (const abbr of ["NYK", "MIA", "CHI", "ORL"]) {
      const depth = clubBenchDepth(saved, abbr, "2026-12-12");
      expect(depth.l10?.games, abbr).toBe(10);
      expect(depth.season?.games, abbr).toBeGreaterThan(10);
      expect(depth.season?.starterMinShare, abbr).toBeGreaterThan(0.5);
      expect(depth.season?.starterMinShare, abbr).toBeLessThan(1);
    }
  });
});
