/**
 * NBA props only the Odds API posts: fantasy scores, turnovers and free throw
 * attempts. Pure: matching, reading an answer, and what may be spent.
 */

import { isPickem, pickPropBooks } from "../lib/research/propBooks";
import { STAT_FAMILIES, STAT_IDS } from "../lib/research/stats";
import type { SavedGameId, SavedLineup, SavedPlayerGame } from "./fixtures/nba/realGoat";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";
import { slateDate, teamByOddsName } from "./fixtures/nba/realLines";
import type { OddsApiEvent, OddsApiEventOdds, OddsApiMarket } from "./oddsApi";
import type { BookId, StatId, Team } from "./types";

export const NBA_ODDS_MARKETS = ["player_fantasy_points", "player_turnovers", "player_frees_attempts"] as const;
/** One credit for each market returned. Up to ten books count as one region. */
export const NBA_ODDS_COST = NBA_ODDS_MARKETS.length;

const MARKET_STAT: Record<string, StatId> = { player_turnovers: "TOV", player_frees_attempts: "FTA" };

export const NBA_ODDS_BOOKS: Record<string, BookId> = {
  prizepicks: "PP",
  underdog: "UD",
  fanduel: "FD",
  draftkings: "DK",
  betmgm: "MGM",
  williamhill_us: "CZR",
  fanatics: "FAN",
  betrivers: "BR",
  betparx: "PRX",
  ballybet: "BAL",
};

export function matchNbaEvent<T extends Pick<SavedGameId, "date" | "away" | "home">>(event: OddsApiEvent, games: readonly T[], teams: readonly Team[]): T | null {
  if (Number.isNaN(Date.parse(event.commence_time))) return null;
  const date = slateDate(event.commence_time);
  const away = teamByOddsName(event.away_team, teams)?.abbr;
  const home = teamByOddsName(event.home_team, teams)?.abbr;
  return games.find((game) => game.date === date && game.away === away && game.home === home) ?? null;
}

/** A name without accents, punctuation or a suffix. */
export function nbaNameKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.'’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface RosterName {
  playerId: number;
  name: string;
}

/** The players of both clubs: each one's latest club this season, and the game's lineup. */
export function gameRoster(game: SavedGameId, logs: readonly SavedPlayerGame[], lineups: readonly SavedLineup[]): RosterName[] {
  const latest = new Map<number, SavedPlayerGame>();
  for (const row of logs) {
    if (row.season !== game.season) continue;
    const held = latest.get(row.playerId);
    if (!held || row.date >= held.date) latest.set(row.playerId, row);
  }
  const roster = new Map<number, RosterName>();
  for (const row of latest.values()) if (row.team === game.away || row.team === game.home) roster.set(row.playerId, { playerId: row.playerId, name: row.name });
  for (const lineup of lineups) {
    if (lineup.date !== game.date || lineup.away !== game.away || lineup.home !== game.home) continue;
    for (const { playerId, name } of [...lineup.awayPlayers, ...lineup.homePlayers]) roster.set(playerId, { playerId, name });
  }
  return [...roster.values()];
}

function statFor(market: string, book: BookId): StatId | null {
  if (market === "player_fantasy_points") return STAT_IDS.find((stat) => STAT_FAMILIES[stat].book === book) ?? null;
  return MARKET_STAT[market] ?? null;
}

function pairOf(market: OddsApiMarket, name: string, book: BookId): Pick<SavedProp, "line" | "over" | "under"> | null {
  const mine = market.outcomes.filter((outcome) => outcome.description === name && typeof outcome.point === "number" && Number.isFinite(outcome.point));
  const over = mine.find((outcome) => outcome.name === "Over");
  if (!over || over.point === undefined) return null;
  const under = mine.find((outcome) => outcome.name === "Under" && outcome.point === over.point);
  if (isPickem(book)) return { line: over.point, over: 0, under: under ? 0 : null };
  if (!under || !over.price || !under.price) return null;
  return { line: over.point, over: over.price, under: under.price };
}

/** One game's props, one a player and stat. Names that fit no single player are returned to be logged. */
export function nbaPropsFromEvent(odds: OddsApiEventOdds, game: SavedGameId, roster: readonly RosterName[]): { props: SavedProp[]; unmatched: string[] } {
  const byName = new Map<string, number | null>();
  for (const { playerId, name } of roster) {
    const key = nbaNameKey(name);
    byName.set(key, byName.has(key) ? null : playerId);
  }
  const unmatched = new Set<string>();
  const offers: SavedProp[] = [];
  for (const bookmaker of odds.bookmakers ?? []) {
    const book = NBA_ODDS_BOOKS[bookmaker.key];
    if (!book) continue;
    for (const market of bookmaker.markets ?? []) {
      const stat = statFor(market.key, book);
      if (!stat) continue;
      for (const name of new Set(market.outcomes.flatMap((outcome) => (outcome.description ? [outcome.description] : [])))) {
        const playerId = byName.get(nbaNameKey(name));
        if (playerId == null) {
          unmatched.add(name);
          continue;
        }
        const pair = pairOf(market, name, book);
        if (pair) offers.push({ vendorGameId: game.vendorId, date: game.date, away: game.away, home: game.home, playerId, stat, ...pair, feed: "odds", book, live: true });
      }
    }
  }
  const props = pickPropBooks(offers, (prop) => `${prop.playerId}|${prop.stat}`).sort((a, b) => a.playerId - b.playerId || a.stat.localeCompare(b.stat));
  return { props, unmatched: [...unmatched] };
}

// ---------------------------------------------------------------------------
// Budget
// ---------------------------------------------------------------------------

const HOUR = 60 * 60_000;
/** The share of the month's credits left for college. */
export const COLLEGE_RESERVE = 0.3;
/** The last pull of a game comes this long before tip. */
export const LAST_PULL_MS = 45 * 60_000;
/** No game is asked earlier than this before tip. */
const EARLIEST_MS = 10 * HOUR;

export interface OddsSpend {
  day: string;
  /** Credits this puller spent that day. */
  spent: number;
  /** When each game was last asked, by vendor id. */
  asked: Record<string, number>;
}

/** Credits this puller may spend today, counting what it already spent. */
export function dailyBudget(remaining: number, used: number, spentToday: number, now: number): number {
  const reserve = Math.ceil((remaining + used) * COLLEGE_RESERVE);
  const date = new Date(now);
  const days = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate() - date.getUTCDate() + 1;
  const free = Math.max(0, remaining + spentToday - reserve);
  return Math.min(remaining + spentToday, Math.floor(free / days));
}

/** Pulls each game gets today. One is the least a covered game gets; more budget refreshes up to hourly. */
export function pullsPerGame(budget: number, games: number): number {
  if (games <= 0) return 0;
  return Math.min(EARLIEST_MS / HOUR, Math.floor(budget / NBA_ODDS_COST / games));
}

export interface OddsGame {
  vendorId: number;
  tip: number;
}

/**
 * The games to ask now, soonest first, within what is left today. With one
 * pull a game it comes shortly before tip. With more, pulls start earlier and
 * repeat no sooner than hourly. `slate` counts the whole night's games.
 */
export function dueOddsGames(games: readonly OddsGame[], spend: OddsSpend, budget: number, now: number, slate = games.length): OddsGame[] {
  const perGame = pullsPerGame(budget, slate);
  let left = Math.floor((budget - spend.spent) / NBA_ODDS_COST);
  const open = games.filter((game) => game.tip > now).sort((a, b) => a.tip - b.tip);
  const every = perGame > 1 ? Math.max(HOUR, EARLIEST_MS / perGame) : 0;
  const window = perGame > 1 ? Math.min(EARLIEST_MS, every * (perGame - 1) + LAST_PULL_MS) : LAST_PULL_MS;
  const due: OddsGame[] = [];
  // First pulls go before refreshes, so every game gets one.
  for (const refresh of [false, true]) {
    for (const game of open) {
      if (left <= 0) return due;
      const asked = spend.asked[game.vendorId];
      if ((asked !== undefined) !== refresh || game.tip - now > window) continue;
      if (asked !== undefined) {
        if (perGame <= 1) continue;
        const closing = game.tip - now <= LAST_PULL_MS && game.tip - asked > LAST_PULL_MS && now - asked >= HOUR / 2;
        if (now - asked < every && !closing) continue;
        const waiting = open.filter((other) => spend.asked[other.vendorId] === undefined && !due.includes(other)).length;
        if (left <= waiting) continue;
      }
      due.push(game);
      left -= 1;
    }
  }
  return due;
}
