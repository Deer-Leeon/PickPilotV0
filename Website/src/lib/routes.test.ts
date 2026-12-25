import { describe, expect, it } from "vitest";
import { matchupHasGame, matchupSectionsFor, routes, studioLinks, switchLeagueHref, withStudioSeason } from "./routes";

describe("switchLeagueHref", () => {
  it("keeps the Studio page and the color, and drops what belongs to the league", () => {
    expect(switchLeagueHref("/nba/studio/matchup", "game=nyk-bos&palette=harbor&section=court", "nfl")).toBe("/nfl/studio/matchup?palette=harbor");
    expect(switchLeagueHref("/nba/studio/players", "player=josh-hart&season=2025", "nfl")).toBe("/nfl/studio/players");
    expect(switchLeagueHref("/nba/studio/players", "player=josh-hart&date=2026-11-14", "nfl")).toBe("/nfl/studio/players");
    expect(switchLeagueHref("/nba/studio/leaders", "", "nfl")).toBe("/nfl/studio/leaders");
    expect(switchLeagueHref("/nba/studio/map", "game=lal-mem", "nfl")).toBe("/nfl/studio/map");
    expect(switchLeagueHref("/nba/studio/team", "team=bkn&date=2026-11-14", "nfl")).toBe("/nfl/studio/team");
    expect(switchLeagueHref("/nba/studio", "palette=harbor", "cbb")).toBe("/cbb/studio?palette=harbor");
    expect(switchLeagueHref("/cbb/studio/players", "player=cbb-1", "nba")).toBe("/nba/studio/players");
  });

  it("opens Games from Games and from anywhere it does not know", () => {
    expect(switchLeagueHref("/nba/studio", "date=2026-11-14", "nfl")).toBe("/nfl/studio");
    expect(switchLeagueHref("/nba/studio/not-a-page", "", "nfl")).toBe("/nfl/studio");
    expect(switchLeagueHref("/nba/games/nyk-bos/odds", "palette=harbor", "nfl")).toBe("/nfl/studio?palette=harbor");
  });
});

describe("routes.studioMockups", () => {
  it("is the bare page for the first pregame widget", () => {
    expect(routes.studioMockups("nba")).toBe("/nba/studio/mockups");
    expect(routes.studioMockups("nba", { group: "pregame", widget: "ai" })).toBe("/nba/studio/mockups");
    expect(routes.studioMockups("nba", { group: "pregame", widget: "share" })).toBe("/nba/studio/mockups?widget=share");
  });

  it("names a later widget, and a group's first widget stays out", () => {
    expect(routes.studioMockups("nba", { widget: "health" })).toBe("/nba/studio/mockups?widget=health");
    expect(routes.studioMockups("nba", { group: "live" })).toBe("/nba/studio/mockups?group=live");
    expect(routes.studioMockups("nba", { group: "live", widget: "game" })).toBe("/nba/studio/mockups?group=live");
    expect(routes.studioMockups("nba", { group: "live", widget: "standings" })).toBe("/nba/studio/mockups?group=live&widget=standings");
    expect(routes.studioMockups("nba", { group: "college", widget: "bench" })).toBe("/nba/studio/mockups?group=college&widget=bench");
  });

  it("keeps the player and the counting stat, and leaves points out", () => {
    expect(routes.studioMockups("nba", { player: "jayson-tatum" })).toBe("/nba/studio/mockups?player=jayson-tatum");
    expect(routes.studioMockups("nba", { dist: "reb" })).toBe("/nba/studio/mockups?dist=reb");
    expect(routes.studioMockups("nba", { group: "live", player: "jayson-tatum", dist: "fg3" })).toBe(
      "/nba/studio/mockups?group=live&player=jayson-tatum&dist=fg3",
    );
    expect(routes.studioMockups("nba", { group: "live", play: 12 })).toBe("/nba/studio/mockups?group=live&play=12");
    expect(routes.studioMockups("nba", { group: "live", shots: "makes" })).toBe("/nba/studio/mockups?group=live&shots=makes");
  });
});

describe("routes.studioMap", () => {
  it("names the date and the game", () => {
    expect(routes.studioMap("nba")).toBe("/nba/studio/map");
    expect(routes.studioMap("nba", "2026-11-14", "nyk-bos")).toBe("/nba/studio/map?date=2026-11-14&game=nyk-bos");
  });
});

describe("routes.studioMatchup", () => {
  it("is the bare page for tonight's first game", () => {
    expect(routes.studioMatchup("nba")).toBe("/nba/studio/matchup");
  });

  it("names the game and date before the reader's choices", () => {
    expect(routes.studioMatchup("nba", "g1", "2026-11-14", { window: "l5", stat: "REB", rotation: "full", section: "lineups" })).toBe(
      "/nba/studio/matchup?game=g1&date=2026-11-14&window=l5&stat=REB&rotation=full&section=lineups",
    );
  });

  it("leaves the defaults out of the URL", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { window: "season", stat: "PTS", rotation: "starters", section: "odds" })).toBe(
      "/nba/studio/matchup?game=g1",
    );
    expect(routes.studioMatchup("nba", "g1", undefined, { compare: "radar", attack: "away" })).toBe("/nba/studio/matchup?game=g1");
  });

  it("keeps Bench's last 10 and its section, and leaves its season default out", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { bench: "l10", section: "bench" })).toBe("/nba/studio/matchup?game=g1&bench=l10&section=bench");
    expect(routes.studioMatchup("nba", "g1", undefined, { bench: "season" })).toBe("/nba/studio/matchup?game=g1");
  });

  it("keeps Team comparison's view and offense", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { team: "l5", compare: "lines", attack: "home" })).toBe(
      "/nba/studio/matchup?game=g1&team=l5&compare=lines&attack=home",
    );
  });

  it("keeps Scoring share's stat after its sample, and leaves points out", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { share: "l10", dist: "reb" })).toBe("/nba/studio/matchup?game=g1&share=l10&dist=reb");
    expect(routes.studioMatchup("nba", "g1", undefined, { dist: "pts" })).toBe("/nba/studio/matchup?game=g1");
  });

  it("writes Game as the Matchup section", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "game" })).toBe("/nba/studio/matchup?game=g1&section=game");
  });
});

describe("matchupSectionsFor", () => {
  it("keeps Game off a scheduled NBA game and last on a live game or a final", () => {
    expect(matchupHasGame("nba", "scheduled")).toBe(false);
    expect(matchupHasGame("nba", "live")).toBe(true);
    expect(matchupHasGame("nba", "final")).toBe(true);
    expect(matchupSectionsFor("nba")).toEqual(["odds", "court", "lineups", "players", "share", "bench", "injuries"]);
    expect(matchupSectionsFor("nba", false)).toEqual(["odds", "court", "lineups", "players", "share", "bench", "injuries"]);
    expect(matchupSectionsFor("nba", true)).toEqual(["odds", "court", "lineups", "players", "share", "bench", "injuries", "game"]);
  });

  it("keeps Game off a live college game and last on a final", () => {
    expect(matchupHasGame("cbb", "scheduled")).toBe(false);
    expect(matchupHasGame("cbb", "live")).toBe(false);
    expect(matchupHasGame("cbb", "final")).toBe(true);
    expect(matchupSectionsFor("cbb", false)).toEqual(["odds", "share", "top25", "splits", "bench", "lineups"]);
    expect(matchupSectionsFor("cbb", true)).toEqual(["odds", "share", "top25", "splits", "bench", "lineups", "game"]);
  });
});

describe("routes.studioPlayers", () => {
  it("is the bare page for the night's best player", () => {
    expect(routes.studioPlayers("nba")).toBe("/nba/studio/players");
  });

  it("names the player, game and date before the reader's choices", () => {
    expect(
      routes.studioPlayers("nba", "josh-hart", "2026-11-14", "g1", { stat: "REB", window: "season", breakdown: "similar", trend: "min", filters: "home" }),
    ).toBe("/nba/studio/players?player=josh-hart&game=g1&date=2026-11-14&stat=REB&window=season&breakdown=similar&trend=min&filters=home");
  });

  it("leaves the defaults out of the URL", () => {
    expect(routes.studioPlayers("nba", "josh-hart", undefined, undefined, { stat: null, window: "l10", breakdown: "court", trend: null })).toBe(
      "/nba/studio/players?player=josh-hart",
    );
  });

  it("keeps the address when the board's sort or stat changes, and leaves the defaults out", () => {
    expect(routes.studioPlayersBoard("nba", { date: "2026-12-07", q: "white" }, { sort: "hitRate" })).toBe(
      "/nba/studio/players?date=2026-12-07&q=white&sort=hitRate",
    );
    expect(routes.studioPlayersBoard("nba", { sort: "hitRate", cat: "PTS", player: "derrick-white" }, { sort: null, cat: "ALL" })).toBe(
      "/nba/studio/players?player=derrick-white",
    );
    expect(routes.studioPlayersBoard("nba", { window: "l10", tab: "zones", cat: "REB" }, { cat: "REB" })).toBe("/nba/studio/players?cat=REB");
  });

  it("keeps the rest of the address when the night changes", () => {
    expect(routes.studioPlayersOn("nba", { player: "josh-hart", date: "2026-12-16", stat: "REB" }, "2026-12-13")).toBe(
      "/nba/studio/players?player=josh-hart&stat=REB&date=2026-12-13",
    );
    expect(routes.studioPlayersOn("nba", { player: "josh-hart", date: "2026-12-16" })).toBe("/nba/studio/players?player=josh-hart");
  });
});

describe("routes.studioLeaders", () => {
  it("names the night and leaves the defaults out", () => {
    expect(routes.studioLeaders("nba")).toBe("/nba/studio/leaders");
    expect(routes.studioLeaders("nba", "2026-12-03")).toBe("/nba/studio/leaders?date=2026-12-03");
    expect(routes.studioLeaders("nba", "2026-12-03", { game: "was-mia", window: "l10", market: "ALL" })).toBe(
      "/nba/studio/leaders?date=2026-12-03&game=was-mia",
    );
    expect(routes.studioLeaders("nba", "2026-12-03", { window: "l5", market: "AST", grade: "A" })).toBe(
      "/nba/studio/leaders?date=2026-12-03&window=l5&market=AST&grade=A",
    );
    expect(routes.studioLeaders("nba", undefined, { game: "", window: "season", grade: "A" })).toBe(
      "/nba/studio/leaders?window=season&grade=A",
    );
  });
});

describe("routes.studioTeam", () => {
  it("names the club and leaves the defaults out", () => {
    expect(routes.studioTeam("nba", "bkn")).toBe("/nba/studio/team?team=bkn");
    expect(routes.studioTeam("nba", "bkn", { date: "2026-12-10", market: "win", window: "season", ranks: "season" })).toBe(
      "/nba/studio/team?team=bkn&date=2026-12-10",
    );
    expect(routes.studioTeam("nba", "bkn", { market: "spread", window: "h2h", ranks: "l5" })).toBe(
      "/nba/studio/team?team=bkn&market=spread&window=h2h&ranks=l5",
    );
  });
});

describe("studioLinks.player", () => {
  it("opens the player on the market a finding is about", () => {
    const links = studioLinks("nba", "2026-11-14");
    expect(links.player("josh-hart", "RA")).toBe("/nba/studio/players?player=josh-hart&date=2026-11-14&stat=RA");
    expect(links.player("josh-hart")).toBe("/nba/studio/players?player=josh-hart&date=2026-11-14");
  });
});

describe("studioLinks.game", () => {
  const links = studioLinks("nba", "2026-11-14");

  it("opens the Matchup section it names, leaving the first one out of the URL", () => {
    expect(links.game("g1", "odds")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14");
    expect(links.game("g1", "lineups")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=lineups");
    expect(links.game("g1", "injuries")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=injuries");
    expect(studioLinks("nba", "2026-06-13").player("jalen-brunson")).toBe("/nba/studio/players?player=jalen-brunson&date=2026-06-13");
    expect(studioLinks("nba").game("nyk-sas", "odds")).toBe("/nba/studio/matchup?game=nyk-sas");
    expect(withStudioSeason("/nba/studio?date=2026-06-13&season=2025")).toBe("/nba/studio?date=2026-06-13");
    expect(withStudioSeason("/nba/studio")).toBe("/nba/studio");
  });
});
