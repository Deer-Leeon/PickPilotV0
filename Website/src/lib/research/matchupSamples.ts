import type { ComparisonWindow, MatchupSample, SampleLine, StatAverages } from "@/data/types";
import { COMPARISON_WINDOWS } from "./matchup";

/** The matchup sample switch: short windows, this season, then 2025-26. */
export const MATCHUP_SAMPLES: readonly MatchupSample[] = ["h2h", "l5", "l10", "l20", "season", "prior"];

/** College Lineups: the same switch without last season, because the college save is one season. */
export const COLLEGE_LINEUP_SAMPLES: readonly MatchupSample[] = ["h2h", "l5", "l10", "l20", "season"];

/** A game the sample maths needs. A full log entry satisfies it. */
export interface SampleGame {
  opponentAbbr: string;
  pts: number;
  reb: number;
  ast: number;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/**
 * The mean of the games, or null when there are none.
 * Missing games are left out of the list before it arrives, and an empty
 * list is never reported as zero.
 */
export function averageLine(games: readonly SampleGame[]): SampleLine {
  if (games.length === 0) return { averages: null, games: 0 };
  const mean = (pick: (game: SampleGame) => number) => round1(games.reduce((sum, game) => sum + pick(game), 0) / games.length);
  const averages: StatAverages = { pts: mean((game) => game.pts), reb: mean((game) => game.reb), ast: mean((game) => game.ast) };
  return { averages, games: games.length };
}

/**
 * The samples the matchup sections offer.
 *
 * `current` and `prior` are each one season, oldest first. Last 5, last 10,
 * last 20 and the season stay inside `current`. Head to head is every game
 * against tonight's opponent in either season. `prior` is last season whole.
 */
export function matchupSamples(
  current: readonly SampleGame[],
  prior: readonly SampleGame[],
  opponentAbbr: string,
): Record<MatchupSample, SampleLine> {
  const both = [...prior, ...current];
  return {
    h2h: averageLine(both.filter((game) => game.opponentAbbr === opponentAbbr)),
    l5: averageLine(current.slice(-5)),
    l10: averageLine(current.slice(-10)),
    l20: averageLine(current.slice(-20)),
    season: averageLine(current),
    prior: averageLine(prior),
  };
}

/** Labels for the matchup sample switch. The current season's label comes from the league. */
export function matchupSampleOptions(currentSeason: string, priorSeason = "'25-'26"): { value: MatchupSample; label: string }[] {
  const labels: Record<MatchupSample, string> = {
    h2h: "H2H",
    l5: "L5",
    l10: "L10",
    l20: "L20",
    season: currentSeason,
    prior: priorSeason,
  };
  return MATCHUP_SAMPLES.map((value) => ({ value, label: labels[value] }));
}

/** Team comparison's switch: L3, then the matchup switch's labels for the windows both offer. */
export function comparisonWindowOptions(currentSeason: string, priorSeason?: string): { value: ComparisonWindow; label: string }[] {
  const labels = new Map<string, string>(matchupSampleOptions(currentSeason, priorSeason).map((option) => [option.value, option.label]));
  labels.set("l3", "L3");
  return COMPARISON_WINDOWS.map((value) => ({ value, label: labels.get(value)! }));
}
