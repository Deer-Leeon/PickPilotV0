import { describe, expect, it } from "vitest";
import { gameForTeam, searchHref, type DatedGame } from "./destination";

const games: DatedGame[] = [
  { id: "bos-nyk", date: "2026-12-09", startsAt: "2026-12-09T00:00:00Z", awayId: "bos", homeId: "nyk" },
  { id: "chi-orl", date: "2026-12-10", startsAt: "2026-12-10T00:00:00Z", awayId: "chi", homeId: "orl" },
  { id: "bos-atl", date: "2026-12-10", startsAt: "2026-12-10T01:00:00Z", awayId: "bos", homeId: "atl" },
  { id: "sas-den", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z", awayId: "sas", homeId: "den" },
];

describe("gameForTeam", () => {
  it("uses the night in view, then the next night, then the last one", () => {
    expect(gameForTeam("bos", games, "2026-12-10")).toEqual({ gameId: "bos-atl", date: "2026-12-10" });
    expect(gameForTeam("sas", games, "2026-12-10")).toEqual({ gameId: "sas-den", date: "2026-12-18" });
    expect(gameForTeam("nyk", games, "2026-12-10")).toEqual({ gameId: "bos-nyk", date: "2026-12-09" });
    expect(gameForTeam("lal", games, "2026-12-10")).toBeNull();
  });
});

describe("searchHref", () => {
  it("opens a player on his game, and a club on the team page", () => {
    const target = { gameId: "bos-atl", date: "2026-12-10" };
    expect(searchHref("nba", "player", "jayson-tatum", target, games, "2026-12-10")).toBe("/nba/studio/players?player=jayson-tatum&game=bos-atl");
    expect(searchHref("nba", "team", "bos", target, games, "2026-12-10")).toBe("/nba/studio/team?team=bos");
    expect(searchHref("nba", "team", "lal", null, games, "2026-12-10")).toBe("/nba/studio/team?team=lal");
    expect(searchHref("nba", "team", "sas", target, games, "2026-12-10", "2026-12-18")).toBe("/nba/studio/team?team=sas&date=2026-12-18");
  });
});
