import type { MatchupSample, SampleLine, StatAverages } from "@/data/types";

/** Last season, as the matchup sample switch labels it. */
export const PRIOR_SEASON_LABEL = "'25-'26";

/** The matchup sample switch, short windows first, then the two seasons. */
export const MATCHUP_SAMPLES: readonly MatchupSample[] = ["h2h", "l5", "l10", "l20", "season", "prior"];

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
 * The six samples the matchup sections offer.
 *
 * `current` and `prior` are each oldest first. Last 5 and last 10 stay inside
 * this season. Last 20 is the last 20 games he played, so it reaches into last
 * season while this one is shorter than 20. Head to head is every game against
 * tonight's opponent, in either season.
 */
export function matchupSamples(current: readonly SampleGame[], prior: readonly SampleGame[], opponentAbbr: string): Record<MatchupSample, SampleLine> {
  const played = [...prior, ...current];
  return {
    h2h: averageLine(played.filter((game) => game.opponentAbbr === opponentAbbr)),
    l5: averageLine(current.slice(-5)),
    l10: averageLine(current.slice(-10)),
    l20: averageLine(played.slice(-20)),
    season: averageLine(current),
    prior: averageLine(prior),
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
    prior: PRIOR_SEASON_LABEL,
  };
  return MATCHUP_SAMPLES.map((value) => ({ value, label: labels[value] }));
}
