import { describe, expect, it } from "vitest";
import { loadMockupCast, loadMockupRest } from "./realMatchupLoad";

describe("loadMockupRest", () => {
  it("counts rest for each of the five players' clubs and the other club in his game", () => {
    const cast = loadMockupCast();
    const rest = loadMockupRest();
    expect(rest.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of rest.entries()) {
      expect(row.club.team.abbr).toBe(cast[index]?.teamAbbr);
      expect(row.opponent).not.toBeNull();
      expect(row.opponent?.team.abbr).not.toBe(row.club.team.abbr);
      expect(row.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const club of [row.club, row.opponent!]) {
        expect(club.restDays === null || club.restDays >= 0).toBe(true);
        expect(club.window).toHaveLength(8);
        expect(club.recent).toBe(club.window.filter((day) => day.played).length);
      }
    }
  });
});
