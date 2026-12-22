import { describe, expect, it } from "vitest";
import { noVig } from "@/lib/research/odds";
import { loadMockupCast, loadMockupWin } from "./realMatchupLoad";

describe("loadMockupWin", () => {
  it("gives each of the five players a saved moneyline for his club", () => {
    const cast = loadMockupCast();
    const lines = loadMockupWin();
    expect(lines.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of lines.entries()) {
      expect(row.away).not.toBeNull();
      expect(row.home).not.toBeNull();
      expect(row.side).not.toBeNull();
      expect(row.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const club = row.side === "away" ? row.away : row.home;
      expect(club?.team.abbr).toBe(cast[index]?.teamAbbr);
      expect(row.away?.team.abbr).not.toBe(row.home?.team.abbr);
      expect(noVig(row.away!.price, row.home!.price)).not.toBeNull();
    }
  });
});