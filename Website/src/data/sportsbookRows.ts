import { savedPropBook } from "../lib/research/propBooks";
import { SPORTSBOOKS } from "./fixtures/nba/league";
import type { BookId } from "./types";

/** Each book's id in the `sportsbook` table. Stored prices point at these, so an id never moves. */
export const BOOK_ROW_ID: Record<BookId, number> = { FD: 1, DK: 2, MGM: 3, CZR: 4, PIN: 5, FAN: 6, BR: 7, PRX: 8, BAL: 9, BW: 10, RB: 11, PP: 12, UD: 13 };

/** The `sportsbook` table's rows. */
export function sportsbookRows() {
  return SPORTSBOOKS.map((book, index) => ({
    id: BOOK_ROW_ID[book.id],
    code: book.id,
    name: book.name,
    brand_color: book.color,
    brand_on_color: book.onColor,
    is_default: true,
    is_active: true,
    sort_order: index + 1,
  }));
}

/** The table id of the book a saved prop comes from. Undefined for a book this code does not know. */
export function propBookRowId(prop: { book?: BookId }): number | undefined {
  return BOOK_ROW_ID[savedPropBook(prop)];
}
