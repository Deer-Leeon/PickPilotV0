import type { BookId, GameTeam, Team, TeamRecord } from "@/data/types";
import { formatOdds, formatSpread } from "@/lib/research/odds";

/** One saved side. Moneyline leaves `line` null. */
export interface MockupLineSide {
  line: number | null;
  price: number;
}

/** One book's saved spread, moneyline, and total. */
export interface MockupLineQuote {
  book: BookId;
  spread: { away: MockupLineSide; home: MockupLineSide };
  moneyline: { away: MockupLineSide; home: MockupLineSide };
  total: { over: MockupLineSide; under: MockupLineSide };
}

/** The latest posted figures for one club, as the slate shows them. */
export interface MockupOddsSide {
  team: Team;
  /** Wins and losses going into the game. */
  record: TeamRecord;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
  spread: { line: string; price: string } | null;
  moneyline: { price: string } | null;
  total: { line: string; price: string } | null;
}

/** Open then latest for one market. Null when that market cannot be compared. */
export interface MockupMarketPath {
  open: string;
  latest: string;
  unchanged: boolean;
}

/**
 * Both clubs' latest prices for one of the five players, and the open-to-latest
 * path under each market. Both sides are null when the club has no saved game.
 */
export interface MockupOdds {
  playerId: string;
  away: MockupOddsSide | null;
  home: MockupOddsSide | null;
  /** Which side is his club. Null when there is no saved game. */
  side: "away" | "home" | null;
  gameDate: string | null;
  matchup: string | null;
  path: {
    spread: MockupMarketPath | null;
    moneyline: MockupMarketPath | null;
    total: MockupMarketPath | null;
  } | null;
  /** True when a price is on screen and only one comparable save exists. */
  oneSave: boolean;
}

/** A posted American price. 0 and a missing figure are no price. */
export function postedOddsPrice(price: number | null | undefined): number | null {
  if (price === undefined || price === null || price === 0 || !Number.isFinite(price)) return null;
  return price;
}

function postedLine(line: number | null | undefined): number | null {
  if (line === undefined || line === null || !Number.isFinite(line)) return null;
  return line;
}

function spreadText(side: MockupLineSide): string | null {
  const line = postedLine(side.line);
  const price = postedOddsPrice(side.price);
  if (line === null || price === null) return null;
  return `${formatSpread(line)} ${formatOdds(price)}`;
}

function moneyText(away: MockupLineSide, home: MockupLineSide): string | null {
  const awayPrice = postedOddsPrice(away.price);
  const homePrice = postedOddsPrice(home.price);
  if (awayPrice === null || homePrice === null) return null;
  return `${formatOdds(awayPrice)} / ${formatOdds(homePrice)}`;
}

function totalText(over: MockupLineSide): string | null {
  const line = postedLine(over.line);
  if (line === null) return null;
  return `O ${line}`;
}

function marketPath(open: string | null, latest: string | null): MockupMarketPath | null {
  if (open === null || latest === null) return null;
  return { open, latest, unchanged: open === latest };
}

function sideFromQuote({ team, record }: GameTeam, quote: MockupLineQuote, club: "away" | "home"): MockupOddsSide {
  const spreadSide = quote.spread[club];
  const spreadLine = postedLine(spreadSide.line);
  const spreadPrice = postedOddsPrice(spreadSide.price);
  const money = postedOddsPrice(quote.moneyline[club].price);
  const totalSide = club === "away" ? "over" : "under";
  const totalLine = postedLine(quote.total[totalSide].line);
  const totalPrice = postedOddsPrice(quote.total[totalSide].price);
  return {
    team,
    record: { ...record },
    spread: spreadLine === null || spreadPrice === null ? null : { line: formatSpread(spreadLine), price: formatOdds(spreadPrice) },
    moneyline: money === null ? null : { price: formatOdds(money) },
    total: totalLine === null || totalPrice === null ? null : { line: `${totalSide === "over" ? "O" : "U"} ${totalLine}`, price: formatOdds(totalPrice) },
  };
}

function hasAnyPrice(side: MockupOddsSide): boolean {
  return side.spread !== null || side.moneyline !== null || side.total !== null;
}

/**
 * The latest quote is the Odds API save when one exists, otherwise the opening
 * line. A path is drawn only when both saves exist and share a book.
 */
export function mockupOddsFromQuotes(
  playerId: string,
  away: GameTeam,
  home: GameTeam,
  clubAbbr: string,
  gameDate: string,
  open: MockupLineQuote | null,
  latest: MockupLineQuote | null,
): MockupOdds {
  const shown = latest ?? open;
  const side = away.team.abbr === clubAbbr ? "away" : home.team.abbr === clubAbbr ? "home" : null;
  const matchup = `${away.team.abbr} @ ${home.team.abbr}`;
  if (!shown) {
    return {
      playerId,
      away: null,
      home: null,
      side,
      gameDate,
      matchup,
      path: null,
      oneSave: false,
    };
  }
  const awaySide = sideFromQuote(away, shown, "away");
  const homeSide = sideFromQuote(home, shown, "home");
  const comparable = open !== null && latest !== null && open.book === latest.book;
  const path = comparable
    ? {
        spread: marketPath(spreadText(open.spread.away), spreadText(latest.spread.away)),
        moneyline: marketPath(moneyText(open.moneyline.away, open.moneyline.home), moneyText(latest.moneyline.away, latest.moneyline.home)),
        total: marketPath(totalText(open.total.over), totalText(latest.total.over)),
      }
    : null;
  const drewPath = path !== null && (path.spread !== null || path.moneyline !== null || path.total !== null);
  return {
    playerId,
    away: hasAnyPrice(awaySide) ? awaySide : null,
    home: hasAnyPrice(homeSide) ? homeSide : null,
    side,
    gameDate,
    matchup,
    path: drewPath ? path : null,
    oneSave: !drewPath && (hasAnyPrice(awaySide) || hasAnyPrice(homeSide)),
  };
}
