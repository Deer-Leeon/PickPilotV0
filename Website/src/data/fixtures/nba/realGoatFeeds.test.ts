import { describe, expect, it } from "vitest";
import { advancedRows, bookProps, fanduelLines, propsUrl, reduceFeeds, shownProps, trackingRows, trimPropsBody, shotZones, teamAverages } from "./realGoatFeeds";
import type { GoatPage, SavedGameId } from "./realGoat";

function page(key: string, kind: GoatPage["kind"], data: unknown[]): GoatPage {
  return { key, kind, body: { data } };
}

const propsOf = (pages: GoatPage[], games: SavedGameId[]) => shownProps(bookProps(pages, games));

const GAME: SavedGameId = { vendorId: 11, date: "2026-12-10", away: "CHI", home: "ORL", season: 2026, state: "scheduled" };
const FINAL: SavedGameId = { vendorId: 10, date: "2026-12-08", away: "BOS", home: "ATL", season: 2026, state: "final" };

describe("reduceFeeds", () => {
  it("keeps a team's season numbers under the category on the page key", () => {
    const pages = [
      page("averages:general:base:0", "averages", [{ season: 2026, team: { abbreviation: "BOS" }, stats: { pts: 118.2, fg_pct: 0.472, pace: "no" } }]),
    ];
    expect(teamAverages(pages)).toEqual([{ season: 2026, category: "general", type: "base", team: "BOS", stats: { pts: 118.2, fg_pct: 0.472 } }]);
  });

  it("keeps a zone's field-goal percentage when the feed nests it", () => {
    const pages = [
      page("averages:shooting:by_zone_opponent:0", "averages", [
        { season: 2026, team: { abbreviation: "ATL" }, stats: { restricted_area: { fg_pct: 0.61, fgm: 20, fga: 33 } } },
      ]),
    ];
    expect(teamAverages(pages)[0]?.stats).toEqual({ restricted_area_fg_pct: 0.61, restricted_area_fgm: 20, restricted_area_fga: 33 });
  });

  it("turns a fractional usage into a percent and skips a quarter row", () => {
    const row = {
      period: 0,
      pace: 99.4,
      usage_percentage: 0.28,
      player: { id: 7 },
      team: { abbreviation: "BOS" },
      game: { season: 2026, date: "2026-12-08" },
    };
    const pages = [page("advanced:0", "advanced", [row, { ...row, period: 1, usage_percentage: 0.9 }])];
    expect(advancedRows(pages)).toEqual([{ season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, pace: 99.4, usage: 28, defRating: null }]);
    expect(advancedRows([page("advanced:0", "advanced", [{ ...row, defensive_rating: 108.4 }])])).toEqual([
      { season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, pace: 99.4, usage: 28, defRating: 108.4 },
    ]);
  });

  it("keeps a complete FanDuel line and lets the live page replace the opening one", () => {
    const prices = {
      vendor: "fanduel",
      game_id: 11,
      spread_away_value: "8.5",
      spread_away_odds: -112,
      spread_home_value: "-8.5",
      spread_home_odds: -108,
      moneyline_away_odds: 188,
      moneyline_home_odds: -225,
      total_value: "223.5",
      total_over_odds: -105,
      total_under_odds: -115,
    };
    const opening = page("odds:opening:2026-12-10:0", "odds", [{ ...prices, total_value: "220.5" }]);
    const live = page("odds:live:2026-12-10:0", "odds", [prices, { ...prices, vendor: "draftkings", total_value: "221" }]);
    const lines = fanduelLines([opening, live], [GAME]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ id: "chi-orl", date: "2026-12-10", book: "FD", total: { over: { line: 223.5, price: -105 } }, live: true });
    expect(fanduelLines([opening], [GAME])[0]).not.toHaveProperty("live");
    expect(fanduelLines([page("odds:live:2026-12-10:0", "odds", [{ ...prices, total_value: null }])], [GAME])).toEqual([]);
  });

  it("writes no line when a moneyline is missing, and writes one when both moneylines are posted", () => {
    const prices = {
      vendor: "fanduel",
      game_id: 11,
      spread_away_value: "8.5",
      spread_away_odds: -112,
      spread_home_value: "-8.5",
      spread_home_odds: -108,
      moneyline_away_odds: 188,
      moneyline_home_odds: -225,
      total_value: "223.5",
      total_over_odds: -105,
      total_under_odds: -115,
    };
    expect(fanduelLines([page("odds:live:2026-12-10:0", "odds", [{ ...prices, moneyline_home_odds: null }])], [GAME])).toEqual([]);
    expect(fanduelLines([page("odds:live:2026-12-10:0", "odds", [prices])], [GAME])[0]).toMatchObject({
      moneyline: { away: { price: 188 }, home: { price: -225 } },
    });
  });

  it("uses DraftKings, then BetMGM, when FanDuel did not post the full line", () => {
    const prices = {
      game_id: 11,
      spread_away_value: "4.5",
      spread_away_odds: -110,
      spread_home_value: "-4.5",
      spread_home_odds: -110,
      moneyline_away_odds: 160,
      moneyline_home_odds: -180,
      total_value: "230.5",
      total_over_odds: -108,
      total_under_odds: -112,
    };
    const opening = page("odds:opening:2026-12-10:0", "odds", [
      { ...prices, vendor: "betmgm", total_value: "229.5" },
      { ...prices, vendor: "draftkings" },
      { ...prices, vendor: "polymarket", total_value: "231.5" },
    ]);
    expect(fanduelLines([opening], [GAME])[0]).toMatchObject({ book: "DK", total: { over: { line: 230.5 } } });
    expect(fanduelLines([page("odds:opening:2026-12-10:0", "odds", [{ ...prices, vendor: "betmgm" }, { ...prices, vendor: "caesars", total_value: "228.5" }])], [GAME])[0]).toMatchObject({
      book: "MGM",
    });
    expect(fanduelLines([page("odds:opening:2026-12-10:0", "odds", [{ ...prices, vendor: "caesars" }])], [GAME])[0]).toMatchObject({ book: "CZR" });
    const withFanDuel = page("odds:opening:2026-12-10:0", "odds", [
      { ...prices, vendor: "draftkings" },
      { ...prices, vendor: "fanduel", total_value: "227.5" },
    ]);
    expect(fanduelLines([withFanDuel], [GAME])[0]).toMatchObject({ book: "FD", total: { over: { line: 227.5 } } });
    const liveOnly = page("odds:live:2026-12-10:0", "odds", [{ ...prices, vendor: "draftkings", total_value: "232.5" }]);
    expect(fanduelLines([withFanDuel, liveOnly], [GAME])[0]).toMatchObject({ book: "FD", total: { over: { line: 227.5 } } });
  });

  it("keeps FanDuel over/under props and drops a milestone", () => {
    const over = {
      vendor: "fanduel",
      game_id: 10,
      player_id: 7,
      prop_type: "points",
      line_value: "26.5",
      market: { type: "over_under", over_odds: -115, under_odds: -105 },
    };
    const props = propsOf(
      [page("props:opening:10", "props", [over, { ...over, prop_type: "points_first3min", market: { type: "milestone", odds: 130 } }])],
      [FINAL],
    );
    expect(props).toEqual([
      { vendorGameId: 10, date: "2026-12-08", away: "BOS", home: "ATL", playerId: 7, stat: "PTS", line: 26.5, over: -115, under: -105 },
    ]);
    const alt = page("props:opening:10", "props", [
      over,
      { ...over, line_value: "27.5", market: { type: "over_under", over_odds: -108, under_odds: -112 } },
    ]);
    expect(propsOf([alt], [FINAL])[0]).toMatchObject({ line: 27.5, over: -108 });
    expect(propsOf([alt], [FINAL])[0]).not.toHaveProperty("live");
    const current = page("props:live:10", "props", [over]);
    for (const pages of [[alt, current], [current, alt]]) expect(propsOf(pages, [FINAL])).toMatchObject([{ line: 26.5, over: -115, live: true }]);
  });

  describe("props from every book", () => {
    const offer = (vendor: string, line: string, over = -110, under = -110, prop_type = "points") => ({
      vendor, game_id: 11, player_id: 7, prop_type, line_value: line, market: { type: "over_under", over_odds: over, under_odds: under },
    });
    const live = (...rows: unknown[]) => page("props:live:11", "props", rows);

    it("keeps one line a book and shows the first book's line with both its prices", () => {
      const offers = bookProps([live(offer("betmgm", "22.5"), offer("draftkings", "23.5", -125, 105), offer("draftkings", "26.5", 160, -220), offer("betway", "4.5", -110, -110, "assists"))], [GAME]);
      expect(offers.map((prop) => [prop.stat, prop.book, prop.line])).toEqual([["AST", "BW", 4.5], ["PTS", "DK", 23.5], ["PTS", "MGM", 22.5]]);
      expect(shownProps(offers)).toMatchObject([{ stat: "AST", book: "BW" }, { stat: "PTS", book: "DK", line: 23.5, over: -125, under: 105, live: true }]);
    });

    it("knows every book BallDontLie lists and skips one it cannot name", () => {
      const vendors = ["fanduel", "draftkings", "betmgm", "caesars", "fanatics", "betrivers", "betparx", "ballybet", "betway", "rebet", "newbook"];
      const offers = bookProps([live(...vendors.map((vendor) => offer(vendor, "20.5")))], [GAME]);
      expect(offers.map((prop) => prop.book ?? "FD").sort()).toEqual(["BAL", "BR", "BW", "CZR", "DK", "FAN", "FD", "MGM", "PRX", "RB"]);
      expect(shownProps(offers)[0]).not.toHaveProperty("book");
    });

    it("takes no opening line for a game with current ones", () => {
      const opening = page("props:opening:11", "props", [offer("fanduel", "20.5"), offer("fanduel", "3.5", -110, -110, "assists")]);
      for (const pages of [[opening, live(offer("draftkings", "21.5"))], [live(offer("draftkings", "21.5")), opening]]) {
        expect(propsOf(pages, [GAME])).toMatchObject([{ stat: "PTS", book: "DK", line: 21.5, live: true }]);
      }
      expect(propsOf([opening, live()], [GAME])).toHaveLength(2);
    });

    it("trims an answer to the rows it reads", () => {
      const rows = [offer("fanduel", "20.5"), offer("rebet", "21.5", 100, -120)];
      const body = { data: [...rows.map((row) => ({ ...row, id: 1, deeplinks: { event: null } })), { ...rows[0], market: { type: "milestone", odds: 120 } }, offer("fanduel", "1.5", -110, -110, "twos_made")] };
      expect(trimPropsBody(body)).toEqual({ data: rows });
      expect(trimPropsBody(null)).toEqual({ data: [] });
    });

    const rung = (vendor: string, line: string, odds: number, prop_type: string) => ({ vendor, game_id: 11, player_id: 7, prop_type, line_value: line, market: { type: "milestone", odds } });

    it("reads a double-double as one Yes price", () => {
      const rows = [rung("draftkings", "0.5", 150, "double_double"), rung("fanduel", "0.5", 900, "triple_double")];
      expect(trimPropsBody({ data: rows })).toEqual({ data: rows });
      expect(propsOf([live(...rows)], [GAME])).toMatchObject([{ stat: "DD", line: 0.5, over: 150, under: null }, { stat: "TD", line: 0.5, over: 900, under: null }]);
    });

    it("falls back to the milestone nearest even odds only when no book posts both sides", () => {
      const ladder = [rung("fanduel", "2", -300, "rebounds_1q"), rung("fanduel", "3", 110, "rebounds_1q"), rung("fanduel", "4", 400, "rebounds_1q")];
      expect(propsOf([live(...ladder)], [GAME])).toMatchObject([{ stat: "Q1REB", line: 2.5, over: 110, under: null, milestone: true }]);
      const both = propsOf([live(...ladder, offer("betparx", "2.5", -120, 100, "rebounds_1q"))], [GAME]);
      expect(both).toMatchObject([{ stat: "Q1REB", book: "PRX", under: 100 }]);
      expect(both[0]).not.toHaveProperty("milestone");
      expect(propsOf([live(rung("fanduel", "20", 110, "points"))], [GAME])).toEqual([]);
    });

    it("asks for every book unless told otherwise", () => {
      expect(propsUrl(11, false)).toBe("https://api.balldontlie.io/v2/odds/player_props?game_id=11");
      expect(propsUrl(11, true, { fanduelOnly: true })).toBe("https://api.balldontlie.io/nba/v2/odds/player_props/opening?game_id=11&vendors%5B%5D=fanduel");
    });
  });

  it("keeps the restricted area apart from the rest of the paint and counts a miss", () => {
    const games = page("games:2026:0", "games", [{ visitor_team: { id: 2, abbreviation: "BOS" }, home_team: { id: 1, abbreviation: "ATL" } }]);
    const shot = (zone: string, made: boolean) => ({ game_id: 10, player_id: 7, team_id: 2, shot_zone_basic: zone, made });
    const zones = shotZones(
      [games, page("shots:2026:2:0", "shots", [shot("Restricted Area", true), shot("In The Paint (Non-RA)", false), shot("Above the Break 3", true), shot("Backcourt", false)])],
      [FINAL],
    );
    expect(zones).toEqual([
      { season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, zone: "atb3", fgm: 1, fga: 1 },
      { season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, zone: "paint", fgm: 0, fga: 1 },
      { season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, zone: "ra", fgm: 1, fga: 1 },
    ]);
  });

  it("merges drives, time of possession and pull-up shooting onto one player game", () => {
    const games = page("games:2026:0", "games", [{ visitor_team: { id: 2, abbreviation: "BOS" }, home_team: { id: 1, abbreviation: "ATL" } }]);
    const rows = trackingRows(
      [
        games,
        page("tracking:drives:0", "tracking", [{ game_id: 10, player_id: 7, team_id: 2, stats: { drives: 11 } }]),
        page("tracking:possessions:0", "tracking", [{ game_id: 10, player_id: 7, team_id: 2, stats: { time_of_poss: 4.2 } }]),
        page("tracking:pullupshot:0", "tracking", [{ game_id: 10, player_id: 7, team_id: 2, stats: { pull_up_fgm: 3, pull_up_fga: 8 } }]),
      ],
      [FINAL],
    );
    expect(rows).toEqual([{ season: 2026, date: "2026-12-08", team: "BOS", playerId: 7, drives: 11, timeOfPoss: 4.2, pullFgm: 3, pullFga: 8 }]);
  });

  it("reads every feed from one list of pages", () => {
    const feeds = reduceFeeds([], []);
    expect(feeds).toEqual({ averages: [], advanced: [], lines: [], props: [], zones: [], tracking: [] });
  });
});
