import type { Game } from "@/data/types";

/** Broadcast networks that are carried nationally. League Pass is not one of them. */
const NATIONAL_NETWORKS = ["TNT", "ESPN", "ABC", "NBC"] as const;
const NATIONAL_TV = new Set<string>(NATIONAL_NETWORKS);

/** The widest spread the Close filter keeps, in points. */
export const CLOSE_SPREAD_LIMIT = 3.5;

export const SLATE_FILTERS = ["all", "national", "close"] as const;
export type SlateFilter = (typeof SLATE_FILTERS)[number];

export function isNationalTv(network: string): boolean {
  return NATIONAL_TV.has(network);
}

/** A posted spread of 3.5 points or fewer. A missing line is not close. */
export function isCloseLine(game: Game): boolean {
  const line = game.markets?.spread.home.line ?? null;
  return line !== null && Math.abs(line) <= CLOSE_SPREAD_LIMIT;
}

export function matchesSlateFilter(game: Game, filter: SlateFilter): boolean {
  if (filter === "national") return isNationalTv(game.network);
  if (filter === "close") return isCloseLine(game);
  return true;
}
