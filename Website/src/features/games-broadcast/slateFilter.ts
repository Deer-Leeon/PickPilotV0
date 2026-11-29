import type { Game } from "@/data/types";

/** Broadcast networks that are carried nationally. League Pass is not one of them. */
const NATIONAL_TV = new Set(["TNT", "ESPN", "ABC", "NBC"]);

export const SLATE_FILTERS = ["all", "national", "close"] as const;
export type SlateFilter = (typeof SLATE_FILTERS)[number];

export const SLATE_FILTER_LABELS: Record<SlateFilter, string> = {
  all: "All",
  national: "National TV",
  close: "Close ≤ 3.5",
};

export function isNationalTv(network: string): boolean {
  return NATIONAL_TV.has(network);
}

/** A posted spread of 3.5 points or fewer. A missing line is not close. */
export function isCloseLine(game: Game): boolean {
  const line = game.markets.spread.home.line;
  return line !== null && Math.abs(line) <= 3.5;
}

export function matchesSlateFilter(game: Game, filter: SlateFilter): boolean {
  if (filter === "national") return isNationalTv(game.network);
  if (filter === "close") return isCloseLine(game);
  return true;
}

export function nationalTvCount(games: readonly Game[]): number {
  return games.filter((game) => isNationalTv(game.network)).length;
}
