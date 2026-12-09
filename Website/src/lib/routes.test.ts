import { describe, expect, it } from "vitest";
import { broadcastLinks, classicLinks, legacyPropsRedirect, routes, studioLinks, switchLeagueHref } from "./routes";

describe("switchLeagueHref", () => {
  it("keeps the Studio page and the color, and drops what belongs to the league", () => {
    expect(switchLeagueHref("/nba/studio/matchup", "game=nyk-bos&palette=harbor&section=court", "nfl")).toBe("/nfl/studio/matchup?palette=harbor");
    expect(switchLeagueHref("/nba/studio/players", "player=josh-hart&date=2026-11-14", "nfl")).toBe("/nfl/studio/players");
    expect(switchLeagueHref("/nba/studio/leaders", "", "nfl")).toBe("/nfl/studio/leaders");
    expect(switchLeagueHref("/nba/studio/map", "game=lal-mem", "nfl")).toBe("/nfl/studio/map");
  });

  it("opens Games from Games and from anywhere it does not know", () => {
    expect(switchLeagueHref("/nba/studio", "date=2026-11-14", "nfl")).toBe("/nfl/studio");
    expect(switchLeagueHref("/nba/studio/not-a-page", "", "nfl")).toBe("/nfl/studio");
    expect(switchLeagueHref("/nba/games/nyk-bos/odds", "palette=harbor", "nfl")).toBe("/nfl/studio?palette=harbor");
  });
});

describe("routes.broadcast", () => {
  it("names the game before the date, and leaves out what is not set", () => {
    expect(routes.broadcast("nba")).toBe("/nba/broadcast");
    expect(routes.broadcastMatchup("nba", "g1", "2026-11-14")).toBe("/nba/broadcast/matchup?game=g1&date=2026-11-14");
    expect(routes.broadcastPlayers("nba", { playerId: "josh-hart", date: "2026-11-14" })).toBe("/nba/broadcast/players?player=josh-hart&date=2026-11-14");
    expect(routes.broadcastLeaders("nba", "2026-11-14")).toBe("/nba/broadcast/leaders?date=2026-11-14");
  });

  it("carries the matchup's section and rotation, leaving Lineups and starters out", () => {
    expect(routes.broadcastMatchup("nba", "g1", undefined, { section: "lineups", rotation: "starters" })).toBe("/nba/broadcast/matchup?game=g1");
    expect(routes.broadcastMatchup("nba", "g1", "2026-11-14", { section: "injuries", rotation: "full" })).toBe(
      "/nba/broadcast/matchup?game=g1&date=2026-11-14&section=injuries&rotation=full",
    );
  });

  it("links a finding about a game to that section of Broadcast Matchup", () => {
    const links = broadcastLinks("nba", "2026-11-14");
    expect(links.game("g1", "odds")).toBe("/nba/broadcast/matchup?game=g1&date=2026-11-14&section=odds");
    expect(links.game("g1", "lineups")).toBe("/nba/broadcast/matchup?game=g1&date=2026-11-14");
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
  });
});

describe("routes.studioPlayers", () => {
  it("is the bare page for the night's best player", () => {
    expect(routes.studioPlayers("nba")).toBe("/nba/studio/players");
  });

  it("names the player, game and date before the reader's choices", () => {
    expect(
      routes.studioPlayers("nba", "josh-hart", "2026-11-14", "g1", { stat: "REB", window: "season", breakdown: "similar", trend: "min" }),
    ).toBe("/nba/studio/players?player=josh-hart&game=g1&date=2026-11-14&stat=REB&window=season&breakdown=similar&trend=min");
  });

  it("leaves the defaults out of the URL", () => {
    expect(routes.studioPlayers("nba", "josh-hart", undefined, undefined, { stat: null, window: "l10", breakdown: "court", trend: null })).toBe(
      "/nba/studio/players?player=josh-hart",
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

describe("routes.game", () => {
  it("opens on Odds when no tab is named", () => {
    expect(routes.game("nba", "g1")).toBe("/nba/games/g1/odds");
  });

  it("names the tab, and the full rotation only when it is asked for", () => {
    expect(routes.game("nba", "g1", "comparison")).toBe("/nba/games/g1/comparison");
    expect(routes.game("nba", "g1", "lineups", { rotation: "full" })).toBe("/nba/games/g1/lineups?rotation=full");
    expect(routes.game("nba", "g1", "lineups", { rotation: "starters" })).toBe("/nba/games/g1/lineups");
  });
});

describe("classicLinks.game", () => {
  it("opens the tab of the same name", () => {
    expect(classicLinks("nba").game("g1", "injuries")).toBe("/nba/games/g1/injuries");
  });
});

describe("studioLinks.game", () => {
  const links = studioLinks("nba", "2026-11-14");

  it("opens the Matchup section of the same name, leaving the first one out of the URL", () => {
    expect(links.game("g1", "odds")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14");
    expect(links.game("g1", "lineups")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=lineups");
    expect(links.game("g1", "injuries")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=injuries");
    expect(links.game("g1", "comparison")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14");
  });
});

describe("Broadcast players and leaders", () => {
  it("charts a stat and opens a tab, leaving shot zones out", () => {
    expect(routes.broadcastPlayers("nba", { playerId: "josh-hart", stat: "REB", tab: "zones" })).toBe("/nba/broadcast/players?player=josh-hart&stat=REB");
    expect(routes.broadcastPlayers("nba", { playerId: "josh-hart", tab: "log" })).toBe("/nba/broadcast/players?player=josh-hart&tab=log");
    expect(broadcastLinks("nba").player("josh-hart", "AST")).toBe("/nba/broadcast/players?player=josh-hart&stat=AST");
  });

  it("opens Leaders on its chart, leaving the table out", () => {
    expect(routes.broadcastLeaders("nba", undefined, { view: "chart" })).toBe("/nba/broadcast/leaders?view=chart");
    expect(routes.broadcastLeaders("nba", "2026-11-14", { gameId: "nyk-bos", view: "table" })).toBe("/nba/broadcast/leaders?date=2026-11-14&game=nyk-bos");
  });

  it("sends old ?view links to where those views live now", () => {
    expect(legacyPropsRedirect("nba", { player: "josh-hart", view: "court", compare: "jalen-brunson" })).toBe(
      "/nba/broadcast/players?player=josh-hart&compare=jalen-brunson&tab=zones",
    );
    expect(legacyPropsRedirect("nba", { view: "radar", date: "2026-11-14", game: "all" })).toBe("/nba/broadcast/leaders?date=2026-11-14&view=chart");
    expect(legacyPropsRedirect("nba", { view: "radar", game: "nyk-bos" })).toBe("/nba/broadcast/leaders?game=nyk-bos&view=chart");
    expect(legacyPropsRedirect("nba", { view: "court", stat: "REB" })).toBe("/nba/broadcast/players?cat=REB&tab=zones");
    expect(legacyPropsRedirect("nba", { view: "studio", player: "josh-hart" })).toBeNull();
    expect(legacyPropsRedirect("nba", { player: "josh-hart" })).toBeNull();
  });
});
