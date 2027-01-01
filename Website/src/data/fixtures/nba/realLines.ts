import type { BookId, GameMarkets, MarketSide, Team } from "../../types";

/** One side of a saved line. Moneyline leaves `line` null. */
export interface SavedLineSide {
  line: number | null;
  price: number;
}

/**
 * One upcoming game's moneyline, spread and total from a single book.
 * Keyed by the slate date and the away-home id, because those teams meet again.
 */
export interface SavedGameLine {
  id: string;
  date: string;
  book: BookId;
  spread: { away: SavedLineSide; home: SavedLineSide };
  moneyline: { away: SavedLineSide; home: SavedLineSide };
  total: { over: SavedLineSide; under: SavedLineSide };
  /** True when the current feed gave it. Absent for an opening line, and for a row saved before this was kept. */
  live?: true;
}

/** The fields the matcher reads from one Odds API event. */
export interface OddsOutcome {
  name: string;
  price: number;
  point?: number;
}

export interface OddsMarket {
  key: string;
  outcomes: readonly OddsOutcome[];
}

export interface OddsBookmaker {
  key: string;
  markets: readonly OddsMarket[];
}

export interface OddsEvent {
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: readonly OddsBookmaker[];
}

export interface ScheduleMatch {
  date: string;
  away: string;
  home: string;
}

/** Odds API names that are not the full name stored on the team. */
const ODDS_TEAM_ABBR: Record<string, string> = {
  "Los Angeles Clippers": "LAC",
};

const BOOK_ID: Record<string, BookId> = {
  fanduel: "FD",
  draftkings: "DK",
  betmgm: "MGM",
  caesars: "CZR",
  williamhill_us: "CZR",
  pinnacle: "PIN",
};

/** FanDuel, then DraftKings, then BetMGM, then the first other book that has all three markets. */
const PREFERRED_BOOKS = ["fanduel", "draftkings", "betmgm"] as const;

/** The slate date is the US calendar date of tip, which is the date on the saved schedule. */
export function slateDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function teamByOddsName(name: string, teams: readonly Team[]): Team | undefined {
  const abbr = ODDS_TEAM_ABBR[name];
  if (abbr) return teams.find((team) => team.abbr === abbr);
  return teams.find((team) => team.fullName === name);
}

function postedPrice(price: number): boolean {
  return typeof price === "number" && Number.isFinite(price) && price !== 0;
}

function side(line: number | null, price: number, book: BookId): MarketSide {
  return { line, price, book, isBest: false };
}

/**
 * One book's three markets. A missing side is a missing line: the total is
 * never filled in from the spread, and the two total prices are never averaged.
 */
export function marketsFromBookmaker(bookmaker: OddsBookmaker, awayName: string, homeName: string): GameMarkets | null {
  const book = BOOK_ID[bookmaker.key];
  if (!book) return null;
  const market = (key: string) => bookmaker.markets.find((entry) => entry.key === key);
  const outcome = (key: string, name: string) => market(key)?.outcomes.find((entry) => entry.name === name);
  const awaySpread = outcome("spreads", awayName);
  const homeSpread = outcome("spreads", homeName);
  const awayPrice = outcome("h2h", awayName);
  const homePrice = outcome("h2h", homeName);
  const over = outcome("totals", "Over");
  const under = outcome("totals", "Under");
  if (!awaySpread || !homeSpread || !awayPrice || !homePrice || !over || !under) return null;
  if (
    typeof awaySpread.point !== "number" ||
    typeof homeSpread.point !== "number" ||
    typeof over.point !== "number" ||
    typeof under.point !== "number"
  ) {
    return null;
  }
  const prices = [awaySpread.price, homeSpread.price, awayPrice.price, homePrice.price, over.price, under.price];
  if (prices.some((price) => !postedPrice(price))) return null;
  return {
    spread: {
      away: side(awaySpread.point, awaySpread.price, book),
      home: side(homeSpread.point, homeSpread.price, book),
    },
    moneyline: {
      away: side(null, awayPrice.price, book),
      home: side(null, homePrice.price, book),
    },
    total: {
      over: side(over.point, over.price, book),
      under: side(under.point, under.price, book),
    },
  };
}

/** Upcoming events that match a schedule row, each priced by one complete book. */
export function savedLinesFromEvents(
  events: readonly OddsEvent[],
  rows: readonly ScheduleMatch[],
  teams: readonly Team[],
  now: Date,
): SavedGameLine[] {
  const lines: SavedGameLine[] = [];
  for (const event of events) {
    const tip = new Date(event.commence_time);
    if (Number.isNaN(tip.getTime()) || tip.getTime() <= now.getTime()) continue;
    const away = teamByOddsName(event.away_team, teams);
    const home = teamByOddsName(event.home_team, teams);
    if (!away || !home) continue;
    const date = slateDate(event.commence_time);
    const row = rows.find((entry) => entry.date === date && entry.away === away.abbr && entry.home === home.abbr);
    if (!row) continue;
    const ranked = [...PREFERRED_BOOKS].flatMap((key) => event.bookmakers.filter((bookmaker) => bookmaker.key === key));
    const rest = event.bookmakers.filter((bookmaker) => !PREFERRED_BOOKS.includes(bookmaker.key as (typeof PREFERRED_BOOKS)[number]));
    let markets: GameMarkets | null = null;
    let book: BookId | null = null;
    for (const bookmaker of [...ranked, ...rest]) {
      markets = marketsFromBookmaker(bookmaker, event.away_team, event.home_team);
      if (!markets) continue;
      book = BOOK_ID[bookmaker.key] ?? null;
      if (book) break;
      markets = null;
    }
    if (!markets || !book) continue;
    lines.push({
      id: `${away.id}-${home.id}`,
      date,
      book,
      spread: { away: markets.spread.away, home: markets.spread.home },
      moneyline: { away: markets.moneyline.away, home: markets.moneyline.home },
      total: { over: markets.total.over, under: markets.total.under },
    });
  }
  lines.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return lines;
}

/** The saved line, as the markets a card reads. One book, so no side is marked best. */
export function marketsFromSaved(line: SavedGameLine): GameMarkets {
  const cell = (saved: SavedLineSide): MarketSide => ({
    line: saved.line,
    price: saved.price,
    book: line.book,
    isBest: false,
  });
  return {
    spread: { away: cell(line.spread.away), home: cell(line.spread.home) },
    moneyline: { away: cell(line.moneyline.away), home: cell(line.moneyline.home) },
    total: { over: cell(line.total.over), under: cell(line.total.under) },
  };
}
