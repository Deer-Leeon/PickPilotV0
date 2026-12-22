import { describe, expect, it } from "vitest";
import { loadMockupComparison } from "./mockupComparisonLoad";
import { loadMockupCast } from "./realMatchupLoad";

describe("loadMockupComparison", () => {
  it("gives each of the five players both clubs' saved profiles", () => {
    const cast = loadMockupCast();
    const rows = loadMockupComparison();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of rows.entries()) {
      expect(row.side).not.toBeNull();
      expect(row.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const club = row.side === "away" ? row.away : row.home;
      expect(club?.team.abbr).toBe(cast[index]?.teamAbbr);
      expect(row.away?.team.abbr).not.toBe(row.home?.team.abbr);
      for (const side of [row.away, row.home]) {
        expect(side?.profile.season.offense.pts.value).toBeGreaterThan(0);
        expect(side?.profile.season.defense.pts.rank).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
