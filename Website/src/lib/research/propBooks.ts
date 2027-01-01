import type { BookId } from "@/data/types";

/** The order a player prop's sportsbook is chosen in. The first book here that posts the prop is the one shown. */
export const PROP_BOOK_ORDER: readonly BookId[] = ["FD", "DK", "MGM", "CZR", "FAN", "BR", "PRX", "BAL", "BW", "RB", "PP", "UD"];

/** The book of a prop saved before props named theirs. Only FanDuel's were saved then. */
export const FIRST_PROP_BOOK: BookId = "FD";

export function savedPropBook(prop: { book?: BookId }): BookId {
  return prop.book ?? FIRST_PROP_BOOK;
}

function rank(book: BookId): number {
  const at = PROP_BOOK_ORDER.indexOf(book);
  return at === -1 ? PROP_BOOK_ORDER.length : at;
}

/** A pick'em site posts a line and no price of its own. */
export function isPickem(book: BookId | null | undefined): boolean {
  return book === "PP" || book === "UD";
}

/**
 * One offer for each prop: a two-sided one before a milestone, then the one
 * from the book that comes first. A prop only one book posts is kept. Offers
 * keep the order their props first appear in.
 */
export function pickPropBooks<T extends { book?: BookId; milestone?: true }>(offers: readonly T[], propOf: (offer: T) => string): T[] {
  const picked = new Map<string, T>();
  for (const offer of offers) {
    const key = propOf(offer);
    const held = picked.get(key);
    if (!held || (held.milestone && !offer.milestone) || (!held.milestone === !offer.milestone && rank(savedPropBook(offer)) < rank(savedPropBook(held)))) picked.set(key, offer);
  }
  return [...picked.values()];
}
