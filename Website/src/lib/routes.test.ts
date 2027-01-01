import { describe, expect, it } from "vitest";
import {
  matchupDefaultSection,
  matchupOpensLiveAtTip,
  matchupHasGame,
  matchupParentFor,
  matchupParentsFor,
  matchupSectionShown,
  matchupSectionsFor,
  matchupSectionsForParent,
  routes,
  studioLinks,
  switchLeagueHref,
  withStudioSeason,
} from "./routes";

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
    expect(routes.studioMatchup("nba", "g1", undefined, { dist: "fg3" })).toBe("/nba/studio/matchup?game=g1&dist=fg3");
    expect(routes.studioMatchup("nba", "g1", undefined, { dist: "pts" })).toBe("/nba/studio/matchup?game=g1");
  });

  it("writes Game as the Matchup section when the game's status is unknown", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "game" })).toBe("/nba/studio/matchup?game=g1&section=game");
  });

  it("leaves a live NBA game's Game default out, and writes Odds so Pre-game stays open", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "game", status: "live" })).toBe("/nba/studio/matchup?game=g1");
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "odds", status: "live" })).toBe("/nba/studio/matchup?game=g1&section=odds");
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "injuries", status: "live" })).toBe("/nba/studio/matchup?game=g1&section=injuries");
  });

  it("leaves a final's Game default out, and sends a Pre-game section to that default", () => {
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "game", status: "final" })).toBe("/nba/studio/matchup?game=g1");
    expect(routes.studioMatchup("nba", "g1", undefined, { section: "odds", status: "final" })).toBe("/nba/studio/matchup?game=g1");
    expect(routes.studioMatchup("cbb", "g1", undefined, { section: "odds", status: "final" })).toBe("/cbb/studio/matchup?game=g1");
  });
});

describe("matchup parents", () => {
  it("shows Pre-game before tip, Pre-game and Live while an NBA game is on, and Post-game when it is over", () => {
    expect(matchupParentsFor("nba", "scheduled")).toEqual(["pre"]);
    expect(matchupParentsFor("nba", "live")).toEqual(["pre", "live"]);
    expect(matchupParentsFor("nba", "final")).toEqual(["post"]);
    expect(matchupParentsFor("nba", "postponed")).toEqual(["pre"]);
  });

  it("keeps an unfinished college game on Pre-game and a final on Post-game", () => {
    expect(matchupParentsFor("cbb", "scheduled")).toEqual(["pre"]);
    expect(matchupParentsFor("cbb", "live")).toEqual(["pre"]);
    expect(matchupParentsFor("cbb", "final")).toEqual(["post"]);
  });

  it("opens Live on a live NBA game, Post-game on a final, and Odds otherwise", () => {
    expect(matchupDefaultSection("nba", "scheduled")).toBe("odds");
    expect(matchupDefaultSection("nba", "live")).toBe("game");
    expect(matchupDefaultSection("nba", "final")).toBe("game");
    expect(matchupDefaultSection("cbb", "live")).toBe("odds");
    expect(matchupDefaultSection("cbb", "final")).toBe("game");
  });

  it("puts Game on Live or Post-game, and every other section on Pre-game", () => {
    expect(matchupParentFor("nba", "live", "game")).toBe("live");
    expect(matchupParentFor("nba", "live", "odds")).toBe("pre");
    expect(matchupParentFor("nba", "live", "injuries")).toBe("pre");
    expect(matchupParentFor("nba", "final", "game")).toBe("post");
    expect(matchupParentFor("nba", "final", "odds")).toBe("post");
    expect(matchupParentFor("nba", "scheduled", "court")).toBe("pre");
    expect(matchupParentFor("cbb", "live", "game")).toBe("pre");
    expect(matchupParentFor("cbb", "final", "game")).toBe("post");
  });

  it("opens Live when an NBA game tips, and leaves a later Pre-game visit alone", () => {
    expect(matchupOpensLiveAtTip("nba", "scheduled", "live")).toBe(true);
    expect(matchupOpensLiveAtTip("nba", "live", "live")).toBe(false);
    expect(matchupOpensLiveAtTip("nba", "scheduled", "scheduled")).toBe(false);
    expect(matchupOpensLiveAtTip("nba", "live", "final")).toBe(false);
    expect(matchupOpensLiveAtTip("cbb", "scheduled", "live")).toBe(false);
  });

  it("keeps a live Odds link on Pre-game, and a final Odds link on Post-game", () => {
    expect(matchupSectionShown("nba", "live", null)).toBe("game");
    expect(matchupSectionShown("nba", "live", "odds")).toBe("odds");
    expect(matchupSectionShown("nba", "live", "game")).toBe("game");
    expect(matchupSectionShown("nba", "final", "odds")).toBe("game");
    expect(matchupSectionShown("nba", "final", null)).toBe("game");
    expect(matchupSectionShown("nba", "scheduled", "game")).toBe("odds");
    expect(matchupSectionShown("nba", "scheduled", null)).toBe("odds");
    expect(matchupSectionShown("cbb", "live", "game")).toBe("odds");
    expect(matchupSectionShown("cbb", "final", "share")).toBe("game");
  });
});

describe("matchupSectionsFor", () => {
  it("keeps Game off the Pre-game sections", () => {
    expect(matchupHasGame("nba", "scheduled")).toBe(false);
    expect(matchupHasGame("nba", "live")).toBe(true);
    expect(matchupHasGame("nba", "final")).toBe(true);
    expect(matchupSectionsFor("nba")).toEqual(["odds", "court", "lineups", "players", "share", "bench", "injuries"]);
    expect(matchupSectionsForParent("nba", "live", "pre")).toEqual(["odds", "court", "lineups", "players", "share", "bench", "injuries"]);
    expect(matchupSectionsForParent("nba", "live", "live")).toEqual(["game"]);
    expect(matchupSectionsForParent("nba", "final", "post")).toEqual(["game"]);
  });

  it("keeps Game off a live college game and on a final's Post-game", () => {
    expect(matchupHasGame("cbb", "scheduled")).toBe(false);
    expect(matchupHasGame("cbb", "live")).toBe(false);
    expect(matchupHasGame("cbb", "final")).toBe(true);
    expect(matchupSectionsFor("cbb")).toEqual(["odds", "top25", "splits", "lineups", "share", "bench"]);
    expect(matchupSectionsForParent("cbb", "live", "pre")).toEqual(["odds", "top25", "splits", "lineups", "share", "bench"]);
    expect(matchupSectionsForParent("cbb", "final", "post")).toEqual(["game"]);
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
    expect(routes.studioPlayersBoard("nba", { sort: "hitRate", cat: "REB", player: "derrick-white" }, { sort: null, cat: "PTS" })).toBe(
      "/nba/studio/players?player=derrick-white",
    );
    expect(routes.studioPlayersBoard("nba", { window: null, tab: "zones", cat: "REB" }, { cat: "REB" })).toBe("/nba/studio/players?cat=REB");
    expect(routes.studioPlayersBoard("nba", { window: "l10" }, { tab: "log" })).toBe("/nba/studio/players?window=l10&tab=log");
    expect(routes.studioPlayersBoard("nba", {}, { game: "bos-chi", only: "1" })).toBe("/nba/studio/players?game=bos-chi&only=1");
    expect(routes.studioPlayersBoard("nba", { games: "bos-chi", cats: "PTS", sample: "l10", find: "tatum" }, { player: "a" })).toBe("/nba/studio/players?player=a&games=bos-chi&find=tatum");
    expect(routes.studioPlayersBoard("nba", {}, { cats: "PTS,AST", sample: "l20" })).toBe("/nba/studio/players?cats=PTS%2CAST&sample=l20");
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
    expect(studioLinks("nba").game("nyk-sas", "odds", "live")).toBe("/nba/studio/matchup?game=nyk-sas&section=odds");
    expect(studioLinks("nba").game("nyk-sas", "odds", "final")).toBe("/nba/studio/matchup?game=nyk-sas");
    expect(withStudioSeason("/nba/studio?date=2026-06-13&season=2025")).toBe("/nba/studio?date=2026-06-13");
    expect(withStudioSeason("/nba/studio")).toBe("/nba/studio");
  });
});
