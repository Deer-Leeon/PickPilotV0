import { savedPropBook } from "../lib/research/propBooks.ts";
import type { PropStat, SavedProp } from "./fixtures/nba/realGoatFeeds";
import type { BookId } from "./types";

/** One book's line and prices for a player and stat. */
export type BookOffer = [book: BookId, playerId: number, stat: PropStat, line: number, over: number, under: number | null, milestone?: 1];

/** Every book's props for one game. `real-props.json` keeps only the one shown for each player and stat. */
export interface SavedBookProps {
  vendorGameId: number;
  date: string;
  away: string;
  home: string;
  /** True when the current feed gave them before tip. */
  live?: true;
  offers: BookOffer[];
}

/** The offers grouped by game, in the order the games first appear. */
export function groupBookProps(offers: readonly SavedProp[]): SavedBookProps[] {
  const games = new Map<number, SavedBookProps>();
  for (const prop of offers) {
    let game = games.get(prop.vendorGameId);
    if (!game) {
      const { vendorGameId, date, away, home, live } = prop;
      game = { vendorGameId, date, away, home, ...(live ? { live } : {}), offers: [] };
      games.set(vendorGameId, game);
    }
    const offer: BookOffer = [savedPropBook(prop), prop.playerId, prop.stat, prop.line, prop.over, prop.under];
    if (prop.milestone) offer.push(1);
    game.offers.push(offer);
  }
  return [...games.values()];
}

/** The grouped offers as saved props again, each naming its book. */
export function ungroupBookProps(games: readonly SavedBookProps[]): SavedProp[] {
  return games.flatMap(({ offers, ...game }) => offers.map(([book, playerId, stat, line, over, under, milestone]): SavedProp => ({ ...game, playerId, stat, line, over, under, ...(milestone ? { milestone: true as const } : {}), book })));
}
