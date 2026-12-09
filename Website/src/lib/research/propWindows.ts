import type { StatId } from "@/data/types";
import { formatPercent } from "@/lib/format";
import { MIN_STAND_OUT_SAMPLE } from "./standOuts/standOut";
import { samplePhrase } from "./standOuts/wording";
import { computeHitRate } from "./hitRate";
import { PRIOR_SEASON_LABEL } from "./matchupSamples";
import { getStatValue, type BoxScoreStats } from "./stats";

/** The Players chart's windows, in the order the row shows them. */
export const PROP_WINDOWS = ["l5", "l10", "season", "h2h", "prior"] as const;
export type PropWindow = (typeof PROP_WINDOWS)[number];

/** Short labels. Last season uses the same mark Matchup does. */
export const PROP_WINDOW_LABELS: Record<PropWindow, string> = {
  l5: "L5",
  l10: "L10",
  season: "Season",
  h2h: "H2H",
  prior: PRIOR_SEASON_LABEL,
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
 * Last 5 and last 10 stay inside this season. Season is this season. Last
 * season is the prior log only. Head to head is every game against tonight's
 * opponent, in either season. `current` and `prior` are each oldest first.
 */
export function propWindowGames<T extends { opponentAbbr: string }>(
  current: readonly T[],
  prior: readonly T[],
  opponentAbbr: string,
  window: PropWindow,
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
      return [...prior, ...current].filter((game) => game.opponentAbbr === opponentAbbr);
  }
}

/** The five windows, each with the games it draws and the hit rate against the line. */
export function propWindows<T extends PropWindowGame>(
  current: readonly T[],
  prior: readonly T[],
  opponentAbbr: string,
  stat: StatId,
  line: number,
): PropWindowFigure<T>[] {
  return PROP_WINDOWS.map((window) => {
    const games = propWindowGames(current, prior, opponentAbbr, window);
    const hit = computeHitRate(games.map((game) => getStatValue(game, stat)), line);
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
