import { describe, expect, it } from "vitest";
import { routes, studioLinks, switchLeagueHref } from "./routes";

describe("switchLeagueHref", () => {
  it("keeps the Studio page and the color, and drops what belongs to the league", () => {
    expect(switchLeagueHref("/nba/studio/matchup", "game=nyk-bos&palette=harbor&section=court", "nfl")).toBe("/nfl/studio/matchup?palette=harbor");
    expect(switchLeagueHref("/nba/studio/players", "player=josh-hart&season=2025", "nfl")).toBe("/nfl/studio/players?season=2025");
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

describe("studioLinks.game", () => {
  const links = studioLinks("nba", "2026-11-14");

  it("opens the Matchup section it names, leaving the first one out of the URL", () => {
    expect(links.game("g1", "odds")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14");
    expect(links.game("g1", "lineups")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=lineups");
    expect(links.game("g1", "injuries")).toBe("/nba/studio/matchup?game=g1&date=2026-11-14&section=injuries");
    expect(studioLinks("nba", "2026-06-13", 2025).player("jalen-brunson")).toBe("/nba/studio/players?player=jalen-brunson&date=2026-06-13&season=2025");
    expect(studioLinks("nba", undefined, 2026).game("nyk-sas", "odds")).toBe("/nba/studio/matchup?game=nyk-sas");
  });
});
