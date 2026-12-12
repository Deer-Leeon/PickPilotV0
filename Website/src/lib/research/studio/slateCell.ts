import type { BookId, Game } from "@/data/types";
import { formatSpread } from "../odds";

export type SlateMarket = "spread" | "moneyline" | "total";
export type SlateSide = "away" | "home" | "over" | "under";

/** What one price on the slate shows. */
export interface SlateCell {
  /** "+4.5", "O 224.5". Null for a moneyline, whose price is the figure. */
  line: string | null;
  price: number;
  book: BookId;
  /** Read from the data, never worked out here. */
  isBest: boolean;
}

/**
 * The cell for one side of one market, or null when that side has no posted
 * line or price, so a missing price is drawn empty and never as 0.
 */
export function slateCell(game: Game, market: SlateMarket, side: SlateSide): SlateCell | null {
  if (!game.markets) return null;
  if (market === "total") {
    if (side !== "over" && side !== "under") return null;
    const cell = game.markets.total[side];
    if (cell.line === null || cell.price === 0) return null;
    return { line: `${side === "over" ? "O" : "U"} ${cell.line}`, price: cell.price, book: cell.book, isBest: cell.isBest };
  }
  if (side !== "away" && side !== "home") return null;
  if (market === "spread") {
    const cell = game.markets.spread[side];
    if (cell.line === null || cell.price === 0) return null;
    return { line: formatSpread(cell.line), price: cell.price, book: cell.book, isBest: cell.isBest };
  }
  const cell = game.markets.moneyline[side];
  if (cell.price === 0) return null;
  return { line: null, price: cell.price, book: cell.book, isBest: cell.isBest };
}
