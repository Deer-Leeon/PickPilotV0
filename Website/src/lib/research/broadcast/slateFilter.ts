import type { Game } from "@/data/types";

/** Broadcast networks that are carried nationally. League Pass is not one of them. */
const NATIONAL_NETWORKS = ["TNT", "ESPN", "ABC", "NBC"] as const;
const NATIONAL_TV = new Set<string>(NATIONAL_NETWORKS);

/** The widest spread the Close filter keeps, in points. */
export const CLOSE_SPREAD_LIMIT = 3.5;

export const SLATE_FILTERS = ["all", "national", "close"] as const;
export type SlateFilter = (typeof SLATE_FILTERS)[number];

export const SLATE_FILTER_LABELS: Record<SlateFilter, string> = {
  all: "All",
  national: "National TV",
  close: `Close ≤ ${CLOSE_SPREAD_LIMIT}`,
};

/** What each filter keeps, in a few words beside the filters. */
export const SLATE_FILTER_HINTS: Record<SlateFilter, string> = {
  all: "Every game on the night",
  national: `On ${NATIONAL_NETWORKS.slice(0, -1).join(", ")} or ${NATIONAL_NETWORKS.at(-1)}`,
  close: `Spread of ${CLOSE_SPREAD_LIMIT} points or less`,
};

/** What an empty board says under each filter. */
export const SLATE_FILTER_EMPTY: Record<SlateFilter, string> = {
  all: "No games posted for this night",
  national: "No national TV games on this night",
  close: "No close games on this night",
};

export function isNationalTv(network: string): boolean {
  return NATIONAL_TV.has(network);
}

/** A posted spread of 3.5 points or fewer. A missing line is not close. */
export function isCloseLine(game: Game): boolean {
  const line = game.markets.spread.home.line;
  return line !== null && Math.abs(line) <= CLOSE_SPREAD_LIMIT;
}

export function matchesSlateFilter(game: Game, filter: SlateFilter): boolean {
  if (filter === "national") return isNationalTv(game.network);
  if (filter === "close") return isCloseLine(game);
  return true;
}

export function nationalTvCount(games: readonly Game[]): number {
  return games.filter((game) => isNationalTv(game.network)).length;
}
