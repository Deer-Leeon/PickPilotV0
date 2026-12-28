import type { MatchupSample } from "@/data/types";
import {
  COLLEGE_STATS,
  clubSampleFromTotals,
  type CollegeClubFigures,
  type CollegeClubGameTotal,
  type CollegeClubRanks,
} from "./collegeLineups";

/** Every rank blank: H2H, last season, or a club missing from the pool. */
export const EMPTY_COLLEGE_RANKS: CollegeClubRanks = {
  pts: null,
  allowed: null,
  margin: null,
  reb: null,
  ast: null,
  fg3m: null,
};

function rankValue(mine: number, values: readonly number[], lowerBetter: boolean): number {
  return values.filter((value) => (lowerBetter ? value < mine : value > mine)).length + 1;
}

function ranksOf(club: CollegeClubFigures, pool: Iterable<CollegeClubFigures>): CollegeClubRanks {
  const ranks = { ...EMPTY_COLLEGE_RANKS };
  const clubs = [...pool];
  for (const stat of COLLEGE_STATS) {
    const mine = club[stat.key].value;
    if (mine === null) continue;
    const values = clubs.flatMap((entry) => {
      const value = entry[stat.key].value;
      return value === null ? [] : [value];
    });
    ranks[stat.key] = rankValue(mine, values, stat.lowerBetter);
  }
  return ranks;
}

/**
 * National ranks for one sample, among every club in the packed totals.
 * Rank 1 is best. A blank figure stays out of that row. H2H has no rank.
 */
export function rankCollegeFigures(
  totals: readonly CollegeClubGameTotal[],
  sample: MatchupSample,
  beforeStartsAt: string,
): Record<string, CollegeClubRanks> {
  if (sample === "h2h" || sample === "prior") return {};
  const byTeam = new Map<string, CollegeClubGameTotal[]>();
  for (const row of totals) {
    const list = byTeam.get(row.teamId);
    if (list) list.push(row);
    else byTeam.set(row.teamId, [row]);
  }
  const figures = new Map<string, CollegeClubFigures>();
  for (const [teamId, games] of byTeam) {
    figures.set(teamId, clubSampleFromTotals(games, sample, beforeStartsAt));
  }
  const ranked: Record<string, CollegeClubRanks> = {};
  for (const [teamId, club] of figures) ranked[teamId] = ranksOf(club, figures.values());
  return ranked;
}

/** One club's ranks on each Lineups sample, at the cutoff of the final that named the five. */
export function clubRankSamples(
  teamId: string,
  totals: readonly CollegeClubGameTotal[],
  beforeStartsAt: string,
): Record<MatchupSample, CollegeClubRanks> {
  const pick = (sample: MatchupSample) => rankCollegeFigures(totals, sample, beforeStartsAt)[teamId] ?? EMPTY_COLLEGE_RANKS;
  return {
    h2h: EMPTY_COLLEGE_RANKS,
    l5: pick("l5"),
    l10: pick("l10"),
    l20: pick("l20"),
    season: pick("season"),
    prior: EMPTY_COLLEGE_RANKS,
  };
}
