import type { StatId } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { computeHitRate } from "./hitRate";
import type { SampleWindow } from "./sample";
import { hasAverage, STAT_FAMILIES, statNoun } from "./stats";

export interface LogSummary {
  rate: number | null;
  hits: number;
  /** Games decided against the line. A push is left out. */
  total: number;
  /** Every game in the window, pushes included. */
  games: number;
  avg: number;
}

/** Hit rate and mean for the whole log, or its last few games. An empty window is left out. */
export function logWindow(values: readonly number[], line: number, take: number | null): LogSummary | null {
  const sample = take === null ? [...values] : values.slice(-take);
  if (sample.length === 0) return null;
  const hit = computeHitRate(sample, line);
  const avg = sample.reduce((sum, value) => sum + value, 0) / sample.length;
  return { rate: hit.rate, hits: hit.hits, total: hit.total, games: sample.length, avg };
}

/** What narrowed the games behind a headline, when it is more than the window. */
export interface HeadlineScope {
  /** Games in the window before any filter. Without it, the summary's own games name the window. */
  windowGames?: number;
  /** Filters switched on. The headline says how many. */
  filterCount?: number;
  /** The player, named first when the page does not name him right above. */
  player?: string;
}

/**
 * A chart's headline: "8 of 10 games over 28.5 points · last 10 · average 27.4".
 * The window names the games in the sample, so a short log reads "last 7".
 * With filters on it also counts them: "4 of 6 games over … · last 10 · 2 filters · …".
 * With a player it leads with his name: "Jalen Brunson · 8 of 10 games over …".
 */
export function logHeadline(summary: LogSummary | null, line: number, stat: StatId, window: SampleWindow, scope: HeadlineScope = {}): string {
  if (!summary || summary.rate === null) return scope.player ? `${scope.player} · no matching games` : "No matching games";
  const lead = scope.player ? `${scope.player} · ` : "";
  const games = `${lead}${summary.hits} of ${summary.total} ${summary.total === 1 ? "game" : "games"}`;
  const filters = scope.filterCount ? ` · ${scope.filterCount} ${scope.filterCount === 1 ? "filter" : "filters"}` : "";
  const span = `${window === "season" ? "this season" : `last ${scope.windowGames ?? summary.games}`}${filters}`;
  if (!hasAverage(stat)) return `${games} with a ${STAT_FAMILIES[stat].label.toLowerCase()} · ${span}`;
  return `${games} over ${line} ${statNoun(stat)} · ${span} · average ${formatAverage(summary.avg)}`;
}
