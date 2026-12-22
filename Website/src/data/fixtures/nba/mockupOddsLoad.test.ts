import { describe, expect, it } from "vitest";
import { loadMockupCast, loadMockupOdds, loadMockupStandings } from "./realMatchupLoad";
import bdlLines from "./real-bdl-lines.json";
import savedLines from "./real-lines.json";
import type { SavedGameLine } from "./realLines";

describe("loadMockupOdds", () => {
  it("gives each of the five players the same game Standings uses", () => {
    const cast = loadMockupCast();
    const odds = loadMockupOdds();
    const standings = loadMockupStandings();
    expect(odds.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of odds.entries()) {
      expect(row.gameDate).toBe(standings[index]?.gameDate);
      expect(row.side).toBe(standings[index]?.side);
      const club = row.side === "away" ? row.away : row.home;
      if (row.away && row.home) {
        expect(club?.team.abbr).toBe(cast[index]?.teamAbbr);
        expect(row.away.spread).not.toBeNull();
        expect(row.home.moneyline).not.toBeNull();
        expect(row.away.total?.line.startsWith("O ")).toBe(true);
        expect(row.home.total?.line.startsWith("U ")).toBe(true);
      } else {
        expect(row.away).toBeNull();
        expect(row.home).toBeNull();
        expect(row.path).toBeNull();
        expect(row.oneSave).toBe(false);
        expect(row.matchup).toMatch(/^[A-Z]{3} @ [A-Z]{3}$/);
      }
    }
  });

  it("draws a path only when the opening line and the latest save share a book", () => {
    const opens = new Map((bdlLines as SavedGameLine[]).map((line) => [`${line.date}|${line.id}`, line]));
    const latests = new Map((savedLines as SavedGameLine[]).map((line) => [`${line.date}|${line.id}`, line]));
    for (const row of loadMockupOdds()) {
      if (!row.gameDate || !row.away || !row.home) continue;
      const id = `${row.away.team.id}-${row.home.team.id}`;
      const open = opens.get(`${row.gameDate}|${id}`);
      const latest = latests.get(`${row.gameDate}|${id}`);
      if (open && latest && open.book === latest.book) {
        expect(row.path).not.toBeNull();
        expect(row.oneSave).toBe(false);
      } else {
        expect(row.path).toBeNull();
        expect(row.oneSave).toBe(true);
      }
    }
  });
});
