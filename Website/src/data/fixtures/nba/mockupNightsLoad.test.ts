import { describe, expect, it } from "vitest";
import { loadMockupCast, loadMockupNights, loadMockupRest } from "./realMatchupLoad";

describe("loadMockupNights", () => {
  it("lists every saved game on the night of each player's game, the same game Health uses", () => {
    const cast = loadMockupCast();
    const nights = loadMockupNights();
    const rest = new Map(loadMockupRest().map((row) => [row.playerId, row]));
    expect(nights.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, night] of nights.entries()) {
      expect(night.team.abbr).toBe(cast[index]?.teamAbbr);
      expect(night.gameDate).toBe(rest.get(night.playerId)?.gameDate);
      const own = night.games.find((game) => game.id === night.gameId);
      expect(own).toBeDefined();
      expect([own?.away.team.abbr, own?.home.team.abbr]).toContain(night.team.abbr);
      expect(night.games.every((game) => game.date === night.gameDate)).toBe(true);
      const tips = night.games.map((game) => game.startsAt);
      expect(tips).toEqual([...tips].sort());
    }
  });
});
