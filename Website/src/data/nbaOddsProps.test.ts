import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { SavedGameId, SavedPlayerGame } from "./fixtures/nba/realGoat";
import { NBA_TEAMS } from "./fixtures/nba/teams";
import { dailyBudget, dueOddsGames, gameRoster, LAST_PULL_MS, matchNbaEvent, NBA_ODDS_BOOKS, nbaNameKey, nbaPropsFromEvent, pullsPerGame } from "./nbaOddsProps";
import { pullNbaOddsProps } from "./nbaOddsPropsPull";
import { askOddsApi, oddsApiUrl } from "./oddsApi";

const HOUR = 3_600_000;
const TIP = "2026-12-12T00:00:00Z";
const tip = Date.parse(TIP);
const game: SavedGameId = { vendorId: 7, date: "2026-12-11", away: "BOS", home: "DEN", season: 2026, state: "scheduled" };
const event = { id: "e1", commence_time: TIP, away_team: "Boston Celtics", home_team: "Denver Nuggets" };
const log = (playerId: number, name: string, team: string, date = "2026-12-09") => ({ season: 2026, date, playerId, name, team }) as SavedPlayerGame;
const market = (key: string, description: string, point: number, price = -137) => ({
  key,
  outcomes: ["Over", "Under"].map((name) => ({ name, description, point, price })),
});
const odds = {
  ...event,
  bookmakers: [
    { key: "prizepicks", markets: [market("player_fantasy_points", "Nikola Jokic", 55.5), market("player_turnovers", "Nobody Here", 2.5)] },
    { key: "underdog", markets: [market("player_fantasy_points", "Nikola Jokic", 54.15)] },
    { key: "fanduel", markets: [market("player_fantasy_points", "Nikola Jokic", 60), market("player_frees_attempts", "Nikola Jokic", 6.5, -110)] },
  ],
};

describe("matching", () => {
  it("finds the game and its players", () => {
    expect(matchNbaEvent(event, [game], NBA_TEAMS)).toBe(game);
    expect(matchNbaEvent({ ...event, home_team: "Miami Heat" }, [game], NBA_TEAMS)).toBeNull();
    expect(nbaNameKey("Nikola Jokić")).toBe("nikola jokic");
    expect(nbaNameKey("Jaren Jackson Jr.")).toBe(nbaNameKey("Jaren Jackson"));
    expect(nbaNameKey("De'Aaron Fox")).toBe("deaaron fox");
    expect(gameRoster(game, [log(1, "A", "DEN"), log(2, "B", "BOS"), log(2, "B", "MIA", "2026-12-10")], [])).toEqual([{ playerId: 1, name: "A" }]);
  });

  it("gives each fantasy stat its own operator's line, without a price", () => {
    const { props, unmatched } = nbaPropsFromEvent(odds, game, [{ playerId: 1, name: "Nikola Jokić" }]);
    expect(unmatched).toEqual(["Nobody Here"]);
    expect(props.map(({ stat, line, over, book, feed }) => [stat, line, over, book, feed])).toEqual([
      ["FSPP", 55.5, 0, "PP", "odds"],
      ["FSUD", 54.15, 0, "UD", "odds"],
      ["FTA", 6.5, -110, "FD", "odds"],
    ]);
    expect(Object.keys(NBA_ODDS_BOOKS).length).toBeLessThanOrEqual(10);
  });
});

describe("budget", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  const none = { day: "2026-12-11", spent: 0, asked: {} };

  it("spreads what is left over the month and keeps a reserve", () => {
    expect(dailyBudget(500, 0, 0, now)).toBe(35);
    expect(dailyBudget(150, 350, 0, now)).toBe(0);
    expect(dailyBudget(490, 10, 10, now)).toBe(35);
  });

  it("pulls once shortly before tip on a small budget", () => {
    const games = [{ vendorId: 1, tip }];
    expect(pullsPerGame(3, 1)).toBe(1);
    expect(dueOddsGames(games, none, 3, tip - 3 * HOUR)).toEqual([]);
    expect(dueOddsGames(games, none, 3, tip - LAST_PULL_MS)).toEqual(games);
    expect(dueOddsGames(games, { ...none, asked: { 1: tip - HOUR } }, 3, tip - 1000)).toEqual([]);
    expect(dueOddsGames(games, { ...none, spent: 3 }, 3, tip - 1000)).toEqual([]);
  });

  it("refreshes at most hourly on a large one", () => {
    const games = [{ vendorId: 1, tip }];
    const at = tip - 5 * HOUR;
    expect(dueOddsGames(games, none, 300, at)).toEqual(games);
    expect(dueOddsGames(games, { ...none, asked: { 1: at - HOUR / 2 } }, 300, at)).toEqual([]);
    expect(dueOddsGames(games, { ...none, asked: { 1: at - HOUR } }, 300, at)).toEqual(games);
  });
});

describe("pullNbaOddsProps", () => {
  let dir = "";
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const answer = (body: unknown, cost = "0") => new Response(JSON.stringify(body), { headers: { "x-requests-remaining": "2000", "x-requests-used": "0", "x-requests-last": cost } });

  it("pulls a due game once and records the spend", async () => {
    dir = mkdtempSync(join(tmpdir(), "odds-"));
    const put = (name: string, body: unknown) => writeFileSync(join(dir, name), JSON.stringify(body));
    put("real-schedule.json", [{ date: game.date, startsAt: TIP, status: "scheduled", away: "BOS", home: "DEN" }]);
    put("real-game-ids.json", [game]);
    put("real-player-games.json", [log(1, "Nikola Jokic", "DEN")]);
    put("real-lineups.json", []);
    const asked: string[] = [];
    const lines: string[] = [];
    const fetchImpl = (async (url: URL) => {
      asked.push(url.pathname);
      return url.pathname.endsWith("/odds") ? answer(odds, "3") : answer([event]);
    }) as unknown as typeof fetch;
    const options = { dir, stateFile: join(dir, "spend.json"), key: "k", now: tip - 10 * 60_000, fetch: fetchImpl, log: (line: string) => lines.push(line) };
    expect(await pullNbaOddsProps(options)).toHaveLength(3);
    expect(lines[0]).toContain("Nobody Here");
    expect(JSON.parse(readFileSync(options.stateFile, "utf8")).spent).toBe(3);
    expect(await pullNbaOddsProps(options)).toEqual([]);
    expect(asked.filter((path) => path.endsWith("/odds"))).toHaveLength(1);
  });

  it("reports a refused call", async () => {
    dir = mkdtempSync(join(tmpdir(), "odds-"));
    const refuse = (async () => new Response("", { status: 401 })) as unknown as typeof fetch;
    await expect(askOddsApi(refuse, oddsApiUrl("x", "events", "k"))).rejects.toThrow("401");
  });
});
