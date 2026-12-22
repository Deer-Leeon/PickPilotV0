import { describe, expect, it } from "vitest";
import { loadMockupCast, loadMockupLastFive } from "./realMatchupLoad";
import { loadRealGames } from "./realSchedule";

describe("loadMockupLastFive", () => {
  it("gives each of the five players both clubs' finished games before his matchup", () => {
    const cast = loadMockupCast();
    const rows = loadMockupLastFive();
    const games = loadRealGames();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of rows.entries()) {
      expect(row.away).not.toBeNull();
      expect(row.home).not.toBeNull();
      expect(row.side).not.toBeNull();
      expect(row.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const club = row.side === "away" ? row.away : row.home;
      expect(club?.team.abbr).toBe(cast[index]?.teamAbbr);
      expect(row.away?.team.abbr).not.toBe(row.home?.team.abbr);
      const matchup = games.find(
        (game) =>
          game.date === row.gameDate &&
          ((game.away.team.abbr === row.away?.team.abbr && game.home.team.abbr === row.home?.team.abbr) ||
            (game.away.team.abbr === row.home?.team.abbr && game.home.team.abbr === row.away?.team.abbr)),
      );
      expect(matchup).toBeDefined();
      for (const side of [row.away, row.home]) {
        expect(side!.games.length).toBeGreaterThan(0);
        expect(side!.games.length).toBeLessThanOrEqual(5);
        for (const game of side!.games) {
          const saved = games.find((entry) => entry.id === game.id && entry.date === game.date);
          expect(saved?.status).toBe("final");
          expect(saved?.date === matchup!.date ? saved.startsAt < matchup!.startsAt : saved!.date < matchup!.date).toBe(true);
          expect(game.date === matchup!.date && game.id === matchup!.id).toBe(false);
          expect(game.score).toBeGreaterThan(0);
          expect(game.opponentScore).toBeGreaterThan(0);
        }
      }
    }
  });
});
