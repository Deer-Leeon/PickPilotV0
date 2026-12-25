import { describe, expect, it } from "vitest";
import { gameForTeam, searchHref, teamNextMatchupHref, upcomingGameForTeam, type ClubGame, type DatedGame } from "./destination";

const games: DatedGame[] = [
  { id: "bos-nyk", date: "2026-12-09", startsAt: "2026-12-09T00:00:00Z", awayId: "bos", homeId: "nyk" },
  { id: "chi-orl", date: "2026-12-10", startsAt: "2026-12-10T00:00:00Z", awayId: "chi", homeId: "orl" },
  { id: "bos-atl", date: "2026-12-10", startsAt: "2026-12-10T01:00:00Z", awayId: "bos", homeId: "atl" },
  { id: "sas-den", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z", awayId: "sas", homeId: "den" },
];

const clubGames: ClubGame[] = [
  { id: "bos-nyk", date: "2026-12-09", startsAt: "2026-12-09T00:00:00Z", awayId: "bos", homeId: "nyk", status: "final" },
  { id: "chi-orl", date: "2026-12-10", startsAt: "2026-12-10T00:00:00Z", awayId: "chi", homeId: "orl", status: "final" },
  { id: "bos-atl", date: "2026-12-10", startsAt: "2026-12-10T01:00:00Z", awayId: "bos", homeId: "atl", status: "final" },
  { id: "den-lac", date: "2026-12-21", startsAt: "2026-12-22T03:30:00Z", awayId: "den", homeId: "lac", status: "live" },
  { id: "tor-was", date: "2026-12-22", startsAt: "2026-12-23T00:00:00Z", awayId: "tor", homeId: "was", status: "scheduled" },
  { id: "cha-orl", date: "2026-12-23", startsAt: "2026-12-24T00:00:00Z", awayId: "cha", homeId: "orl", status: "scheduled" },
  { id: "por-bos", date: "2026-12-23", startsAt: "2026-12-24T00:30:00Z", awayId: "por", homeId: "bos", status: "scheduled" },
  { id: "sas-den", date: "2026-12-18", startsAt: "2026-12-18T02:00:00Z", awayId: "sas", homeId: "den", status: "final" },
];

describe("gameForTeam", () => {
  it("uses the night in view, then the next night, then the last one", () => {
    expect(gameForTeam("bos", games, "2026-12-10")).toEqual({ gameId: "bos-atl", date: "2026-12-10" });
    expect(gameForTeam("sas", games, "2026-12-10")).toEqual({ gameId: "sas-den", date: "2026-12-18" });
    expect(gameForTeam("nyk", games, "2026-12-10")).toEqual({ gameId: "bos-nyk", date: "2026-12-09" });
    expect(gameForTeam("lal", games, "2026-12-10")).toBeNull();
  });
});

describe("upcomingGameForTeam", () => {
  it("opens the soonest unfinished game, including a live one, and the last when none remain", () => {
    expect(upcomingGameForTeam("bos", clubGames)).toEqual({ gameId: "por-bos", date: "2026-12-23" });
    expect(upcomingGameForTeam("tor", clubGames)).toEqual({ gameId: "tor-was", date: "2026-12-22" });
    expect(upcomingGameForTeam("den", clubGames)).toEqual({ gameId: "den-lac", date: "2026-12-21" });
    expect(upcomingGameForTeam("chi", clubGames)).toEqual({ gameId: "chi-orl", date: "2026-12-10" });
    expect(upcomingGameForTeam("lal", clubGames)).toBeNull();
  });
});

describe("teamNextMatchupHref", () => {
  it("opens that club's soonest unfinished game, and leaves tonight and the first game out", () => {
    expect(teamNextMatchupHref("nba", "tor", clubGames, "2026-12-22")).toBe("/nba/studio/matchup");
    expect(teamNextMatchupHref("nba", "bos", clubGames, "2026-12-22")).toBe("/nba/studio/matchup?game=por-bos&date=2026-12-23");
    expect(teamNextMatchupHref("nba", "den", clubGames, "2026-12-22")).toBe("/nba/studio/matchup?date=2026-12-21");
    expect(teamNextMatchupHref("nba", "lal", clubGames, "2026-12-22")).toBeNull();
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

  it("opens a college club on the team page, and a college player on Players", () => {
    const target = { gameId: "cbb-2514-cbb-127", date: "2026-11-02" };
    expect(searchHref("cbb", "team", "cbb-127", target, [], "2026-11-02")).toBe("/cbb/studio/team?team=cbb-127");
    expect(searchHref("cbb", "player", "cbb-4711255", target, [], "2026-11-02")).toBe("/cbb/studio/players?player=cbb-4711255&game=cbb-2514-cbb-127");
  });
});
