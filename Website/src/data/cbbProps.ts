/**
 * College player props from an Odds API event. The pull writes the saved
 * rows. Tests never call the vendor. The website reads the saved file.
 */

import type { BookId } from "./types";
import type { SavedCbbGame, SavedCbbPlayerGame, SavedCbbProp, SavedCbbTeam } from "./fixtures/cbb/savedCbb";

export const CBB_PROP_MARKETS = [
  "player_points",
  "player_rebounds",
  "player_assists",
  "player_threes",
  "player_points_rebounds",
  "player_points_assists",
  "player_rebounds_assists",
  "player_points_rebounds_assists",
] as const;

export const CBB_PROP_REASK_MS = 20 * 60_000;
export const CBB_PROP_HORIZON_DAYS = 2;

const MARKET_STAT: Record<(typeof CBB_PROP_MARKETS)[number], SavedCbbProp["stat"]> = {
  player_points: "PTS",
  player_rebounds: "REB",
  player_assists: "AST",
  player_threes: "3PM",
  player_points_rebounds: "PR",
  player_points_assists: "PA",
  player_rebounds_assists: "RA",
  player_points_rebounds_assists: "PRA",
};

const BOOK_ID: Record<string, BookId> = {
  fanduel: "FD",
  draftkings: "DK",
  betmgm: "MGM",
  caesars: "CZR",
  williamhill_us: "CZR",
  pinnacle: "PIN",
};

const PREFERRED_BOOKS = ["fanduel", "draftkings", "betmgm"] as const;

export interface OddsApiEvent {
  id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
}

export interface OddsApiOutcome {
  name: string;
  description?: string;
  price: number;
  point?: number;
}

export interface OddsApiMarket {
  key: string;
  outcomes: readonly OddsApiOutcome[];
}

export interface OddsApiBookmaker {
  key: string;
  markets: readonly OddsApiMarket[];
}

export interface OddsApiEventOdds extends OddsApiEvent {
  bookmakers: readonly OddsApiBookmaker[];
}

export interface CbbPropMatch {
  event: OddsApiEvent;
  game: SavedCbbGame;
}

/** Eastern slate date of an Odds API tip. */
export function cbbOddsDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** Today through the next two Eastern days, as `YYYY-MM-DD`. */
export function cbbPropHorizon(now: Date): { from: string; to: string } {
  const from = cbbOddsDate(now.toISOString());
  const later = new Date(now.getTime() + CBB_PROP_HORIZON_DAYS * 24 * 60 * 60_000);
  return { from, to: cbbOddsDate(later.toISOString()) };
}

export function normalizeCbbName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clubMatches(oddsName: string, team: SavedCbbTeam): boolean {
  const want = normalizeCbbName(oddsName);
  if (!want) return false;
  if (normalizeCbbName(team.fullName) === want) return true;
  const cityNick = normalizeCbbName(`${team.city} ${team.nickname}`);
  return cityNick === want;
}

/** The saved game this Odds API event is, or null when the date or clubs do not match. */
export function matchCbbOddsEvent(event: OddsApiEvent, games: readonly SavedCbbGame[], teams: readonly SavedCbbTeam[]): SavedCbbGame | null {
  const date = cbbOddsDate(event.commence_time);
  const byId = new Map(teams.map((team) => [team.id, team]));
  const hits = games.filter((game) => {
    if (game.date !== date) return false;
    const away = byId.get(game.away);
    const home = byId.get(game.home);
    if (!away || !home) return false;
    return clubMatches(event.away_team, away) && clubMatches(event.home_team, home);
  });
  return hits.length === 1 ? hits[0]! : null;
}

export function matchCbbOddsEvents(events: readonly OddsApiEvent[], games: readonly SavedCbbGame[], teams: readonly SavedCbbTeam[]): CbbPropMatch[] {
  const matched: CbbPropMatch[] = [];
  for (const event of events) {
    const game = matchCbbOddsEvent(event, games, teams);
    if (game) matched.push({ event, game });
  }
  return matched;
}

function postedPrice(price: number): boolean {
  return typeof price === "number" && Number.isFinite(price) && price !== 0;
}

function postedLine(point: number | undefined): point is number {
  return typeof point === "number" && Number.isFinite(point);
}

interface SidePair {
  line: number;
  over: number;
  under: number;
}

function marketPair(market: OddsApiMarket, player: string): SidePair | null {
  const mine = market.outcomes.filter((outcome) => outcome.description && normalizeCbbName(outcome.description) === player);
  const over = mine.find((outcome) => outcome.name === "Over");
  const under = mine.find((outcome) => outcome.name === "Under");
  if (!over || !under) return null;
  if (!postedLine(over.point) || !postedLine(under.point) || over.point !== under.point) return null;
  if (!postedPrice(over.price) || !postedPrice(under.price)) return null;
  return { line: over.point, over: over.price, under: under.price };
}

function pickBook(odds: OddsApiEventOdds, marketKey: string, player: string): { book: BookId; pair: SidePair } | null {
  const books = odds.bookmakers.flatMap((bookmaker) => {
    const book = BOOK_ID[bookmaker.key];
    const market = bookmaker.markets.find((entry) => entry.key === marketKey);
    if (!book || !market) return [];
    const pair = marketPair(market, player);
    return pair ? [{ key: bookmaker.key, book, pair }] : [];
  });
  for (const preferred of PREFERRED_BOOKS) {
    const found = books.find((entry) => entry.key === preferred);
    if (found) return { book: found.book, pair: found.pair };
  }
  return books[0] ? { book: books[0].book, pair: books[0].pair } : null;
}

function boxPlayers(logs: readonly SavedCbbPlayerGame[], game: SavedCbbGame): SavedCbbPlayerGame[] {
  const clubs = new Set([game.away, game.home]);
  const seen = new Map<string, SavedCbbPlayerGame>();
  for (const row of logs) {
    if (!clubs.has(row.team)) continue;
    const have = seen.get(row.playerId);
    if (!have || row.date > have.date) seen.set(row.playerId, row);
  }
  return [...seen.values()];
}

/** One box player for this posted name, or null when none or more than one match. */
export function joinCbbPropName(name: string, players: readonly SavedCbbPlayerGame[]): SavedCbbPlayerGame | null {
  const want = normalizeCbbName(name);
  if (!want) return null;
  const hits = players.filter((player) => normalizeCbbName(player.name) === want);
  return hits.length === 1 ? hits[0]! : null;
}

function namesOnOdds(odds: OddsApiEventOdds): string[] {
  const names = new Set<string>();
  for (const book of odds.bookmakers) {
    for (const market of book.markets) {
      if (!(market.key in MARKET_STAT)) continue;
      for (const outcome of market.outcomes) {
        if (outcome.description) names.add(outcome.description);
      }
    }
  }
  return [...names];
}

/** Posted props for one matched game. An unmatched or ambiguous name is left out. */
export function propsFromCbbEvent(odds: OddsApiEventOdds, game: SavedCbbGame, logs: readonly SavedCbbPlayerGame[]): SavedCbbProp[] {
  const players = boxPlayers(logs, game);
  const rows: SavedCbbProp[] = [];
  for (const name of namesOnOdds(odds)) {
    const player = joinCbbPropName(name, players);
    if (!player) continue;
    const key = normalizeCbbName(name);
    for (const market of CBB_PROP_MARKETS) {
      const picked = pickBook(odds, market, key);
      if (!picked) continue;
      rows.push({
        gameId: game.id,
        date: game.date,
        playerId: player.playerId,
        stat: MARKET_STAT[market],
        line: picked.pair.line,
        over: picked.pair.over,
        under: picked.pair.under,
        book: picked.book,
      });
    }
  }
  return rows.sort((a, b) => a.playerId.localeCompare(b.playerId) || a.stat.localeCompare(b.stat));
}

export function cbbGameStarted(game: SavedCbbGame, now: Date): boolean {
  if (game.status === "live" || game.status === "final") return true;
  const tip = Date.parse(game.startsAt);
  return Number.isFinite(tip) && tip <= now.getTime();
}

export function cbbPropDue(game: SavedCbbGame, now: Date, checkedAt: number | undefined): boolean {
  if (game.status !== "scheduled") return false;
  const { from, to } = cbbPropHorizon(now);
  if (game.date < from || game.date > to) return false;
  if (cbbGameStarted(game, now)) return false;
  return checkedAt === undefined || now.getTime() - checkedAt >= CBB_PROP_REASK_MS;
}

/**
 * Keep last pre-tip prices after tip. A started game with no saved prop stays
 * without a line. Unstarted games that were asked replace their rows.
 */
export function mergeCbbProps(
  previous: readonly SavedCbbProp[],
  fresh: readonly SavedCbbProp[],
  games: readonly SavedCbbGame[],
  asked: ReadonlySet<string>,
  now: Date,
): SavedCbbProp[] {
  const byId = new Map(games.map((game) => [game.id, game]));
  const kept = previous.filter((row) => {
    const game = byId.get(row.gameId);
    if (!game) return false;
    if (cbbGameStarted(game, now)) return true;
    return !asked.has(row.gameId);
  });
  const frozen = kept.map((row) => {
    const game = byId.get(row.gameId);
    return game && cbbGameStarted(game, now) ? { ...row, live: true as const } : row;
  });
  const incoming = fresh.filter((row) => {
    const game = byId.get(row.gameId);
    return game !== undefined && !cbbGameStarted(game, now) && asked.has(row.gameId);
  });
  return [...frozen, ...incoming].sort((a, b) => a.date.localeCompare(b.date) || a.gameId.localeCompare(b.gameId) || a.playerId.localeCompare(b.playerId) || a.stat.localeCompare(b.stat));
}
