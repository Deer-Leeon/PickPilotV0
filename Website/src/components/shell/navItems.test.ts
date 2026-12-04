import { describe, expect, it } from "vitest";
import { activeClassicNav, classicNavItems } from "./navItems";

describe("classic navigation", () => {
  it("keeps Games lit on every page of a game", () => {
    expect(activeClassicNav("/nba/games")).toBe("games");
    expect(activeClassicNav("/nba/games/lal-mem/matchup")).toBe("games");
    expect(activeClassicNav("/nba/games/lal-mem/injuries")).toBe("games");
    expect(activeClassicNav("/nba/players")).toBe("players");
    expect(activeClassicNav("/nba/players/josh-hart")).toBe("players");
    expect(activeClassicNav("/nba/leaders")).toBe("leaders");
  });

  it("opens the players index with no player, and Leaders comes last as the secondary item", () => {
    expect(classicNavItems("nba").map((item) => [item.label, item.href, item.secondary])).toEqual([
      ["Games", "/nba/games", false],
      ["Players", "/nba/players", false],
      ["Leaders", "/nba/leaders", true],
    ]);
  });

  it("opens the remembered player's page from Players", () => {
    const [, players] = classicNavItems("nba", { playerId: "josh-hart" });
    expect(players!.href).toBe("/nba/players/josh-hart");
  });
});
