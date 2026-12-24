/**
 * The rest of the GOAT pages: team averages, pace, opening lines, props, and
 * shot zones. The website reads the reduced rows. The raw pages stay in the checkpoint.
 */
import type { BookId } from "../../types";
import type { GoatPage, SavedGameId } from "./realGoat";
import type { SavedGameLine } from "./realLines";

/** Same order as the Odds API lines: FanDuel, DraftKings, BetMGM, then any other book the site can name. */
const ODDS_BOOK: Record<string, BookId> = {
  fanduel: "FD",
  draftkings: "DK",
  betmgm: "MGM",
  caesars: "CZR",
  williamhill_us: "CZR",
  pinnacle: "PIN",
};
const PREFERRED_ODDS_BOOKS = ["fanduel", "draftkings", "betmgm"];

function oddsBookRank(vendor: string): { book: BookId; rank: number } | null {
  const book = ODDS_BOOK[vendor];
  if (!book) return null;
  const preferred = PREFERRED_ODDS_BOOKS.indexOf(vendor);
  return { book, rank: preferred === -1 ? PREFERRED_ODDS_BOOKS.length : preferred };
}

export type PropStat = "PTS" | "AST" | "REB" | "3PM" | "PA" | "PR" | "RA" | "PRA" | "DD";
export type ShotZone = "paint" | "lc3" | "rc3" | "atb3" | "mid";

export interface SavedTeamAverage {
  season: number;
  category: string;
  type: string;
  team: string;
  stats: Record<string, number>;
}

export interface SavedAdvanced {
  season: number;
  date: string;
  team: string;
  playerId: number;
  pace: number | null;
  /** Usage as a percent. Null when the feed left it out. */
  usage: number | null;
}

export interface SavedProp {
  vendorGameId: number;
  date: string;
  away: string;
  home: string;
  playerId: number;
  stat: PropStat;
  line: number;
  over: number;
  under: number;
  /** True when the current feed gave it before tip. Absent for an opening price, and for a row saved before this was kept. */
  live?: true;
}

export interface SavedShotZone {
  season: number;
  date: string;
  team: string;
  playerId: number;
  zone: ShotZone;
  fgm: number;
  fga: number;
}

export interface GoatFeeds {
  averages: SavedTeamAverage[];
  advanced: SavedAdvanced[];
  lines: SavedGameLine[];
  props: SavedProp[];
  zones: SavedShotZone[];
}

const PROP_STATS: Record<string, PropStat> = {
  points: "PTS",
  assists: "AST",
  rebounds: "REB",
  threes: "3PM",
  points_assists: "PA",
  points_rebounds: "PR",
  rebounds_assists: "RA",
  points_rebounds_assists: "PRA",
  double_double: "DD",
};

const ZONE_NAMES: Record<string, ShotZone> = {
  "restricted area": "paint",
  "in the paint (non-ra)": "paint",
  "mid-range": "mid",
  "left corner 3": "lc3",
  "right corner 3": "rc3",
  "above the break 3": "atb3",
};

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function list(body: unknown): unknown[] {
  const data = record(body)?.data;
  return Array.isArray(data) ? data : [];
}

function integer(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function finite(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function abbrOf(node: unknown): string | null {
  const team = record(node);
  const value = team?.abbreviation;
  return typeof value === "string" && value.trim() ? value.trim().toUpperCase() : null;
}

function numbers(node: unknown, prefix = ""): Record<string, number> {
  const stats = record(node);
  if (!stats) return {};
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(stats)) {
    const number = finite(value);
    if (number !== null) {
      out[prefix + key] = number;
      continue;
    }
    const child = record(value);
    if (child) Object.assign(out, numbers(child, `${prefix}${key}_`));
  }
  return out;
}

function averageKey(key: string): { category: string; type: string } | null {
  const parts = key.split(":");
  if (parts[0] !== "averages" || !parts[1] || !parts[2]) return null;
  return { category: parts[1], type: parts[2] };
}

/** Team season rows. The category and type live on the page key, because the body does not repeat them. */
export function teamAverages(pages: readonly GoatPage[]): SavedTeamAverage[] {
  const rows: SavedTeamAverage[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    if (page.kind !== "averages") continue;
    const label = averageKey(page.key);
    if (!label) continue;
    for (const item of list(page.body)) {
      const row = record(item);
      const team = abbrOf(row?.team);
      const season = integer(row?.season);
      if (!row || !team || season === null) continue;
      const key = `${season}|${label.category}|${label.type}|${team}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ season, category: label.category, type: label.type, team, stats: numbers(row.stats) });
    }
  }
  return rows.sort((a, b) => a.category.localeCompare(b.category) || a.type.localeCompare(b.type) || a.team.localeCompare(b.team));
}

/** One full-game pace and usage row per player. A fraction usage becomes a percent. */
export function advancedRows(pages: readonly GoatPage[]): SavedAdvanced[] {
  const rows: SavedAdvanced[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    if (page.kind !== "advanced") continue;
    for (const item of list(page.body)) {
      const row = record(item);
      const game = record(row?.game);
      const period = integer(row?.period);
      if (!row || !game || (period !== null && period !== 0)) continue;
      const season = integer(game.season);
      const date = typeof game.date === "string" ? game.date : null;
      const team = abbrOf(row.team);
      const playerId = integer(record(row.player)?.id);
      if (season === null || !date || !team || playerId === null) continue;
      const key = `${date}|${team}|${playerId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const usage = finite(row.usage_percentage);
      rows.push({
        season,
        date,
        team,
        playerId,
        pace: finite(row.pace),
        usage: usage === null ? null : Math.round((usage <= 1 ? usage * 100 : usage) * 100) / 100,
      });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.team.localeCompare(b.team) || a.playerId - b.playerId);
}

interface PostedLine {
  line: SavedGameLine;
  rank: number;
  live: boolean;
}

function lineFromOdds(row: Record<string, unknown>, game: SavedGameId): { line: SavedGameLine; rank: number } | null {
  const ranked = typeof row.vendor === "string" ? oddsBookRank(row.vendor) : null;
  if (!ranked) return null;
  const spreadAway = finite(row.spread_away_value);
  const spreadHome = finite(row.spread_home_value);
  const total = finite(row.total_value);
  const prices = {
    spreadAway: finite(row.spread_away_odds),
    spreadHome: finite(row.spread_home_odds),
    moneyAway: finite(row.moneyline_away_odds),
    moneyHome: finite(row.moneyline_home_odds),
    over: finite(row.total_over_odds),
    under: finite(row.total_under_odds),
  };
  if (spreadAway === null || spreadHome === null || total === null || Object.values(prices).some((price) => price === null)) return null;
  const side = (line: number, price: number) => ({ line, price });
  return {
    rank: ranked.rank,
    line: {
      id: `${game.away.toLowerCase()}-${game.home.toLowerCase()}`,
      date: game.date,
      book: ranked.book,
      spread: { away: side(spreadAway, prices.spreadAway!), home: side(spreadHome, prices.spreadHome!) },
      moneyline: { away: { line: null, price: prices.moneyAway! }, home: { line: null, price: prices.moneyHome! } },
      total: { over: side(total, prices.over!), under: side(total, prices.under!) },
    },
  };
}

/** A later quote replaces an earlier one only when it is from the same book or a book we prefer more. A live page can replace the opening line for that book. */
function preferLine(current: PostedLine, next: PostedLine): boolean {
  if (next.live !== current.live) return next.live && next.rank <= current.rank;
  return next.rank < current.rank || (next.rank === current.rank && next.line.book === current.line.book);
}

/** Spread, moneyline, and total. FanDuel, then DraftKings, then BetMGM, then the first other book that posted all three. */
export function fanduelLines(pages: readonly GoatPage[], games: readonly SavedGameId[]): SavedGameLine[] {
  const byVendor = new Map(games.map((game) => [game.vendorId, game]));
  const lines = new Map<string, PostedLine>();
  const ordered = [...pages.filter((page) => page.kind === "odds")].sort((a, b) => Number(a.key.includes(":live:")) - Number(b.key.includes(":live:")));
  for (const page of ordered) {
    const live = page.key.includes(":live:");
    for (const item of list(page.body)) {
      const row = record(item);
      const game = row ? byVendor.get(integer(row.game_id) ?? -1) : undefined;
      if (!row || !game) continue;
      const posted = lineFromOdds(row, game);
      if (!posted) continue;
      const key = `${posted.line.date}|${posted.line.id}`;
      const next = { line: posted.line, rank: posted.rank, live };
      const current = lines.get(key);
      if (!current || preferLine(current, next)) lines.set(key, next);
    }
  }
  return [...lines.values()].map((posted): SavedGameLine => (posted.live ? { ...posted.line, live: true } : posted.line)).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/** How far the two prices sit from a pick-em. The posted line is the closer pair. */
function juice(over: number, under: number): number {
  return Math.abs(over + 110) * 1000 + Math.abs(under + 110);
}

function propStat(value: unknown): PropStat | null {
  return typeof value === "string" ? (PROP_STATS[value] ?? null) : null;
}

/** FanDuel over/under props. Milestone and partial-game props are left out. A current price replaces the opening one. */
export function fanduelProps(pages: readonly GoatPage[], games: readonly SavedGameId[]): SavedProp[] {
  const byVendor = new Map(games.map((game) => [game.vendorId, game]));
  const props = new Map<string, SavedProp>();
  for (const page of pages) {
    if (page.kind !== "props") continue;
    const live = page.key.includes(":live:");
    for (const item of list(page.body)) {
      const row = record(item);
      const market = record(row?.market);
      const game = row ? byVendor.get(integer(row.game_id) ?? -1) : undefined;
      const stat = propStat(row?.prop_type);
      const playerId = integer(row?.player_id);
      const line = finite(row?.line_value);
      const over = finite(market?.over_odds);
      const under = finite(market?.under_odds);
      if (!row || row.vendor !== "fanduel" || market?.type !== "over_under" || !game || !stat || playerId === null || line === null || over === null || under === null) continue;
      const key = `${game.vendorId}|${playerId}|${stat}`;
      const next: SavedProp = { vendorGameId: game.vendorId, date: game.date, away: game.away, home: game.home, playerId, stat, line, over, under, ...(live ? { live } : {}) };
      const current = props.get(key);
      if (current?.live && !live) continue;
      if (current && Boolean(current.live) === live && juice(current.over, current.under) <= juice(over, under)) continue;
      props.set(key, next);
    }
  }
  return [...props.values()].sort((a, b) => a.date.localeCompare(b.date) || a.away.localeCompare(b.away) || a.playerId - b.playerId || a.stat.localeCompare(b.stat));
}

function zoneName(value: unknown): ShotZone | null {
  return typeof value === "string" ? (ZONE_NAMES[value.trim().toLowerCase()] ?? null) : null;
}

/** Makes and attempts per player, game, and zone. Restricted area and the rest of the paint are one zone. */
export function shotZones(pages: readonly GoatPage[], games: readonly SavedGameId[]): SavedShotZone[] {
  const byVendor = new Map(games.map((game) => [game.vendorId, game]));
  const teams = new Map<number, string>();
  for (const page of pages) {
    if (page.kind !== "games") continue;
    for (const item of list(page.body)) {
      const game = record(item);
      for (const side of [game?.visitor_team, game?.home_team]) {
        const team = record(side);
        const id = integer(team?.id);
        const abbr = abbrOf(team);
        if (id !== null && abbr) teams.set(id, abbr);
      }
    }
  }
  const totals = new Map<string, SavedShotZone>();
  for (const page of pages) {
    if (page.kind !== "shots") continue;
    for (const item of list(page.body)) {
      const row = record(item);
      const game = row ? byVendor.get(integer(row.game_id) ?? -1) : undefined;
      const playerId = integer(row?.player_id);
      const zone = zoneName(row?.shot_zone_basic);
      const team = row ? teams.get(integer(row.team_id) ?? -1) : undefined;
      if (!row || !game || playerId === null || !zone || !team || typeof row.made !== "boolean") continue;
      const key = `${game.date}|${team}|${playerId}|${zone}`;
      const current = totals.get(key) ?? { season: game.season, date: game.date, team, playerId, zone, fgm: 0, fga: 0 };
      current.fga += 1;
      if (row.made) current.fgm += 1;
      totals.set(key, current);
    }
  }
  return [...totals.values()].sort((a, b) => a.date.localeCompare(b.date) || a.team.localeCompare(b.team) || a.playerId - b.playerId || a.zone.localeCompare(b.zone));
}

/** Every new feed, from the pages already on disk. */
export function reduceFeeds(pages: readonly GoatPage[], games: readonly SavedGameId[]): GoatFeeds {
  return {
    averages: teamAverages(pages),
    advanced: advancedRows(pages),
    lines: fanduelLines(pages, games),
    props: fanduelProps(pages, games),
    zones: shotZones(pages, games),
  };
}
