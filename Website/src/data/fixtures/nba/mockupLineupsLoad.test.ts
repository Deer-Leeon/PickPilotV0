import { describe, expect, it } from "vitest";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { loadMockupLineups } from "./mockupLineupsLoad";
import { loadGoatIndex, loadMockupCast } from "./realMatchupLoad";
import { buildRealMatchupSource } from "./realMatchup";
import { loadRealGames } from "./realSchedule";
import { NBA_TEAMS } from "./teams";

describe("loadMockupLineups", () => {
  it("gives each of the five players both clubs' starters, in the saved order, with the lineup status", () => {
    const cast = loadMockupCast();
    const rows = loadMockupLineups();
    const games = loadRealGames();
    const index = loadGoatIndex();
    const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [indexAt, row] of rows.entries()) {
      const club = row.side === "away" ? row.away : row.home;
      expect(club?.team.abbr).toBe(cast[indexAt]?.teamAbbr);
      const team = teams.get(cast[indexAt]!.teamAbbr);
      if (!team) continue;
      const game = clubGame(games, (entry) => entry.away.team.abbr === team.abbr || entry.home.team.abbr === team.abbr);
      if (!game) {
        expect(row.away).toBeNull();
        expect(row.status).toBeNull();
        continue;
      }
      const source = buildRealMatchupSource(game, index);
      expect(row.gameDate).toBe(game.date);
      expect(row.status).toBe(source.rosters.lineupStatus);
      expect(row.away?.starters.map((entry) => entry.player.id)).toEqual(source.rosters.away.starters.map((entry) => entry.player.id));
      expect(row.home?.starters.map((entry) => entry.player.id)).toEqual(source.rosters.home.starters.map((entry) => entry.player.id));
      for (const starter of [...(row.away?.starters ?? []), ...(row.home?.starters ?? [])]) {
        expect(starter.samples.season).toBeDefined();
      }
    }
  });

  it("shows a saved five only when that Health game has a lineup that can be placed", () => {
    const games = loadRealGames();
    const index = loadGoatIndex();
    const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
    for (const [indexAt, row] of loadMockupLineups().entries()) {
      const team = teams.get(loadMockupCast()[indexAt]!.teamAbbr);
      if (!team) continue;
      const game = clubGame(games, (entry) => entry.away.team.abbr === team.abbr || entry.home.team.abbr === team.abbr);
      if (!game) {
        expect(row.away?.starters ?? []).toEqual([]);
        expect(row.home?.starters ?? []).toEqual([]);
        continue;
      }
      const source = buildRealMatchupSource(game, index);
      const saved = index.lineups.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`);
      const placed = source.rosters.away.starters.length === 5 && source.rosters.home.starters.length === 5;
      if (placed) {
        expect(saved, `${game.date} ${game.away.team.abbr}@${game.home.team.abbr}`).toBeDefined();
        expect(row.away?.starters).toHaveLength(5);
        expect(row.home?.starters).toHaveLength(5);
      } else {
        expect(row.away?.starters ?? []).toHaveLength(0);
        expect(row.home?.starters ?? []).toHaveLength(0);
        if (game.status === "scheduled" && !saved) {
          expect(row.status).toBe("projected");
        }
      }
    }
  });
});
