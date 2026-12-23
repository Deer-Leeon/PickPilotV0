import type { Game, GameMarkets, MarketSide } from "@/data/types";
import { formatOdds, formatSpread } from "@/lib/research/odds";

/** The open caption under each Matchup price, or the one line when the saves cannot be compared. */
export interface LinePath {
  captions: {
    spread: { away: string | null; home: string | null };
    moneyline: { away: string | null; home: string | null };
    total: { over: string | null; under: string | null };
  } | null;
  note: string | null;
}

const EMPTY: LinePath = { captions: null, note: null };

/** A posted American price. 0 and a missing figure are no price. */
function postedPrice(price: number | null | undefined): number | null {
  if (price === undefined || price === null || price === 0 || !Number.isFinite(price)) return null;
  return price;
}

function postedLine(line: number | null | undefined): number | null {
  if (line === undefined || line === null || !Number.isFinite(line)) return null;
  return line;
}

function bookOf(markets: GameMarkets): string {
  return markets.spread.away.book;
}

function spreadCaption(open: MarketSide, latest: MarketSide): string | null {
  const openLine = postedLine(open.line);
  const openPrice = postedPrice(open.price);
  const latestLine = postedLine(latest.line);
  const latestPrice = postedPrice(latest.price);
  if (openLine === null || openPrice === null || latestLine === null || latestPrice === null) return null;
  const line = formatSpread(openLine);
  if (openLine === latestLine && openPrice !== latestPrice) return `Open ${line} ${formatOdds(openPrice)}`;
  return `Open ${line}`;
}

function moneyCaption(open: MarketSide, latest: MarketSide): string | null {
  const openPrice = postedPrice(open.price);
  const latestPrice = postedPrice(latest.price);
  if (openPrice === null || latestPrice === null) return null;
  return `Open ${formatOdds(openPrice)}`;
}

function totalCaption(open: MarketSide, latest: MarketSide, side: "over" | "under"): string | null {
  const openLine = postedLine(open.line);
  const openPrice = postedPrice(open.price);
  const latestLine = postedLine(latest.line);
  const latestPrice = postedPrice(latest.price);
  if (openLine === null || openPrice === null || latestLine === null || latestPrice === null) return null;
  return `Open ${side === "over" ? "o" : "u"}${openLine}`;
}

function bdlNote({ lineLive, status }: Pick<Game, "lineLive" | "status">): string {
  if (!lineLive) return "Saved line";
  return status === "live" || status === "final" ? "Last line before tip" : "Latest line";
}

/**
 * The Matchup card keeps the latest price on the button. When the opening line
 * and the latest save share a book, each side gets its open caption. One save
 * gets one note, which never calls a price the opening line unless that is
 * known. A missing price is left out.
 */
export function linePath(game: Pick<Game, "markets" | "openMarkets" | "lineFeed" | "lineLive" | "status">): LinePath {
  const latest = game.markets;
  if (!latest) return EMPTY;
  const open = game.openMarkets ?? null;
  if (open && !game.lineLive && game.lineFeed === "odds" && bookOf(open) === bookOf(latest)) {
    return {
      captions: {
        spread: { away: spreadCaption(open.spread.away, latest.spread.away), home: spreadCaption(open.spread.home, latest.spread.home) },
        moneyline: { away: moneyCaption(open.moneyline.away, latest.moneyline.away), home: moneyCaption(open.moneyline.home, latest.moneyline.home) },
        total: { over: totalCaption(open.total.over, latest.total.over, "over"), under: totalCaption(open.total.under, latest.total.under, "under") },
      },
      note: null,
    };
  }
  if (game.lineFeed === "bdl") return { captions: null, note: bdlNote(game) };
  if (game.lineFeed === "odds") return { captions: null, note: "Only the latest line was saved" };
  return EMPTY;
}
