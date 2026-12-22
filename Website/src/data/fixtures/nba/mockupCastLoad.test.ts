import { describe, expect, it } from "vitest";
import { loadMockupCast } from "./realMatchupLoad";

describe("loadMockupCast", () => {
  it("names five players on five clubs from the saved season", () => {
    const cast = loadMockupCast();
    expect(cast).toHaveLength(5);
    expect(new Set(cast.map((player) => player.teamAbbr)).size).toBe(5);
    for (const player of cast) {
      expect(player.teamName.length).toBeGreaterThan(player.teamAbbr.length);
      expect(player.mates.some((mate) => mate.id === player.id && mate.pts > 0)).toBe(true);
    }
  });

  it("carries each player's season shot attempts", () => {
    for (const player of loadMockupCast()) {
      const him = player.mates.find((mate) => mate.id === player.id);
      expect(him?.fga).not.toBeNull();
      expect(him?.fga ?? 0).toBeGreaterThanOrEqual((him?.pts ?? 0) / 3);
    }
  });
});
