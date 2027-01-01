import type { StatId } from "@/data/types";
import { formatPercent } from "@/lib/format";
import { MIN_STAND_OUT_SAMPLE } from "./standOuts/standOut";
import { samplePhrase } from "./standOuts/wording";
import { computeHitRate } from "./hitRate";
import { statGames, statValues, type BoxScoreStats } from "./stats";

/** The Players chart's windows, in the order the row shows them. */
export const PROP_WINDOWS = ["l5", "l10", "season", "prior", "h2h"] as const;
export type PropWindow = (typeof PROP_WINDOWS)[number];

/** Short labels for the chart's windows. */
export const PROP_WINDOW_LABELS: Record<PropWindow, string> = {
  l5: "L5",
  l10: "L10",
  season: "Season",
  prior: "25/26",
  h2h: "H2H",
};

/** A game the window maths needs. A full log entry satisfies it. */
export interface PropWindowGame extends BoxScoreStats {
  opponentAbbr: string;
}

export interface PropWindowFigure<T> {
  window: PropWindow;
  label: string;
  /** Oldest first, so the chart opens on the newest. */
  games: readonly T[];
  hits: number;
  /** Games decided against the line. A push is left out. */
  total: number;
  /**
   * The rate to print. Null below five decided games, and null when nothing
   * was decided: a short sample says nothing, and an empty one is never 0%.
   */
  rate: number | null;
}

/**
 * The games one window draws.
 *
 * `current`, `prior` and `older` are each one season, oldest first. Last 5, last 10
 * and this season stay inside `current`. 25/26 is `prior` on its own. Head to
 * head is every game against tonight's opponent in every saved season.
 */
export function propWindowGames<T extends { opponentAbbr: string }>(
  current: readonly T[],
  prior: readonly T[],
  opponentAbbr: string,
  window: PropWindow,
  older: readonly T[] = [],
): T[] {
  switch (window) {
    case "l5":
      return current.slice(-5);
    case "l10":
      return current.slice(-10);
    case "season":
      return [...current];
    case "prior":
      return [...prior];
    case "h2h":
      return [...older, ...prior, ...current].filter((game) => game.opponentAbbr === opponentAbbr);
  }
}

/** The windows, each with the games it draws and the hit rate against the line. */
export function propWindows<T extends PropWindowGame>(
  current: readonly T[],
  prior: readonly T[],
  opponentAbbr: string,
  stat: StatId,
  line: number,
  older: readonly T[] = [],
): PropWindowFigure<T>[] {
  const now = statGames(current, stat);
  const before = statGames(prior, stat);
  const oldest = statGames(older, stat);
  return PROP_WINDOWS.map((window) => {
    const games = propWindowGames(now, before, opponentAbbr, window, oldest);
    const hit = computeHitRate(statValues(games, stat), line);
    return {
      window,
      label: PROP_WINDOW_LABELS[window],
      games,
      hits: hit.hits,
      total: hit.total,
      rate: hit.total >= MIN_STAND_OUT_SAMPLE && hit.rate !== null ? hit.rate : null,
    };
  });
}

/**
 * What a window cell is called. A rate is "last 10, 80%". A short sample that
 * still has games is just "head to head". Only an empty window says it has
 * no matching games.
 */
export function propWindowName(window: PropWindow, rate: number | null, games: number): string {
  const phrase = samplePhrase(window);
  if (rate !== null) return `${phrase}, ${formatPercent(rate)}`;
  return games === 0 ? `${phrase}, no matching games` : phrase;
}
