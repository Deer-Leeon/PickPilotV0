import type { MatchupSample, SampleLine, StatAverages } from "@/data/types";

/** The matchup sample switch, short windows first, then the season on screen. */
export const MATCHUP_SAMPLES: readonly MatchupSample[] = ["h2h", "l5", "l10", "l20", "season"];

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
 * `current` is oldest first and is one season. Last 5, last 10, last 20,
 * the season, and head to head all stay inside it.
 */
export function matchupSamples(current: readonly SampleGame[], opponentAbbr: string): Record<MatchupSample, SampleLine> {
  return {
    h2h: averageLine(current.filter((game) => game.opponentAbbr === opponentAbbr)),
    l5: averageLine(current.slice(-5)),
    l10: averageLine(current.slice(-10)),
    l20: averageLine(current.slice(-20)),
    season: averageLine(current),
  };
}

/** Labels for the matchup sample switch. The current season's label comes from the league. */
export function matchupSampleOptions(currentSeason: string): { value: MatchupSample; label: string }[] {
  const labels: Record<MatchupSample, string> = {
    h2h: "H2H",
    l5: "L5",
    l10: "L10",
    l20: "L20",
    season: currentSeason,
  };
  return MATCHUP_SAMPLES.map((value) => ({ value, label: labels[value] }));
}
