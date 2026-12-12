import type { Game } from "@/data/types";

/** Networks carried nationally. League Pass is not one of them. */
const NATIONAL_TV = new Set(["TNT", "ESPN", "ABC", "NBC"]);

export const STUDIO_FILTERS = ["all", "national", "close"] as const;
export type StudioFilter = (typeof STUDIO_FILTERS)[number];

export const STUDIO_FILTER_LABELS: Record<StudioFilter, string> = {
  all: "All",
  national: "National TV",
  close: "Close ≤ 3.5",
};

/** A posted home spread of 3.5 points or fewer. A missing line is not close. */
export function isCloseStudioLine(game: Game): boolean {
  const line = game.markets?.spread.home.line ?? null;
  return line !== null && Math.abs(line) <= 3.5;
}

export function matchesStudioFilter(game: Game, filter: StudioFilter): boolean {
  if (filter === "national") return NATIONAL_TV.has(game.network);
  if (filter === "close") return isCloseStudioLine(game);
  return true;
}
