import { describe, expect, it } from "vitest";
import { activeStudioNav, studioNavItems } from "./studioNavItems";

describe("studio navigation", () => {
  it("keeps Games lit on a game's matchup", () => {
    expect(activeStudioNav("/nba/studio")).toBe("games");
    expect(activeStudioNav("/nba/studio/matchup")).toBe("games");
    expect(activeStudioNav("/nba/studio/players")).toBe("players");
    expect(activeStudioNav("/nba/studio/leaders")).toBe("leaders");
  });

  it("opens tonight's pages with no context, and Leaders comes last as the secondary item", () => {
    const items = studioNavItems("nba");
    expect(items.map((item) => [item.label, item.href, item.secondary])).toEqual([
      ["Games", "/nba/studio", false],
      ["Players", "/nba/studio/players", false],
      ["Leaders", "/nba/studio/leaders", true],
    ]);
  });

  it("carries the date on every link, and the game and player on Players", () => {
    const [games, players, leaders] = studioNavItems("nba", { date: "2026-11-14", gameId: "nyk-bos", playerId: "jalen-brunson" });
    expect(games!.href).toBe("/nba/studio?date=2026-11-14");
    expect(players!.href).toBe("/nba/studio/players?player=jalen-brunson&game=nyk-bos&date=2026-11-14");
    expect(leaders!.href).toBe("/nba/studio/leaders?date=2026-11-14");
  });
});
