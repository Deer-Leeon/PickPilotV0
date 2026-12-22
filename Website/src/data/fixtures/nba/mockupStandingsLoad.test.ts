import { describe, expect, it } from "vitest";
import { finalsBefore } from "@/lib/research/studio/mockupStandings";
import { loadMockupCast, loadMockupStandings } from "./realMatchupLoad";
import { loadRealGames } from "./realSchedule";
import savedStandings from "./real-standings.json";
import type { SavedStanding } from "./realStandings";

describe("loadMockupStandings", () => {
  it("gives each of the five players both clubs' saved standings and marks his side", () => {
    const cast = loadMockupCast();
    const rows = loadMockupStandings();
    const games = loadRealGames();
    const saved = new Map((savedStandings as SavedStanding[]).map((row) => [row.abbr, row]));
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
          game.away.team.abbr === row.away?.team.abbr &&
          game.home.team.abbr === row.home?.team.abbr,
      );
      expect(matchup).toBeDefined();
      for (const side of [row.away, row.home]) {
        const standing = saved.get(side!.team.abbr);
        expect(standing).toBeDefined();
        expect(side!.conference).toBe(standing!.conference);
        expect(side!.conferenceRank).toBe(standing!.conferenceRank);
        expect(side!.record).toEqual({ wins: standing!.wins, losses: standing!.losses });
        expect(side!.home).toEqual(standing!.home);
        expect(side!.road).toEqual(standing!.road);
        expect(side!.conferenceRank).toBeGreaterThan(0);
      }
    }
  });

  it("lists each club's whole conference with both clubs in the game marked", () => {
    for (const row of loadMockupStandings()) {
      const conferences = new Set([row.away?.conference, row.home?.conference]);
      expect(row.tables.map((table) => table.conference)).toEqual([...conferences]);
      const marked = row.tables.flatMap((table) => table.rows.filter((entry) => entry.inGame).map((entry) => entry.team.abbr));
      expect(marked.sort()).toEqual([row.away!.team.abbr, row.home!.team.abbr].sort());
      for (const table of row.tables) expect(table.rows).toHaveLength(15);
    }
    const crossConference = loadMockupStandings().filter((row) => row.away?.conference !== row.home?.conference);
    expect(crossConference.length).toBeGreaterThan(0);
    for (const row of crossConference) expect(row.tables).toHaveLength(2);
  });

  it("counts the conference table from finals before a game that has not been played", () => {
    const games = loadRealGames();
    const lastFinal = games.filter((game) => game.status === "final").reduce((latest, game) => (game.date > latest ? game.date : latest), "");
    const after = loadMockupStandings().filter((row) => row.gameDate !== null && row.gameDate > lastFinal);
    expect(after.length).toBeGreaterThan(0);
    for (const row of after) {
      const game = games.find((entry) => entry.date === row.gameDate && entry.away.team.abbr === row.away?.team.abbr && entry.home.team.abbr === row.home?.team.abbr);
      expect(game, row.playerId).toBeDefined();
      const before = finalsBefore(game!, games);
      for (const entry of row.tables.flatMap((table) => table.rows)) {
        const played = before.filter((final) => final.away.team.abbr === entry.team.abbr || final.home.team.abbr === entry.team.abbr);
        if (played.length === 0) {
          expect(entry.wins, entry.team.abbr).toBeNull();
          continue;
        }
        const wins = played.filter((final) => (final.away.team.abbr === entry.team.abbr ? final.away.score! > final.home.score! : final.home.score! > final.away.score!)).length;
        expect([entry.team.abbr, entry.wins, entry.losses], entry.team.abbr).toEqual([entry.team.abbr, wins, played.length - wins]);
      }
    }
  });
});
