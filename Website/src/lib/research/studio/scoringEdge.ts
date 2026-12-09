import type { StatAverages } from "@/data/types";

export const EDGE_STATS = ["PTS", "REB", "AST", "PRA"] as const;
export type EdgeStat = (typeof EDGE_STATS)[number];

/** The season figure the duel edge is measured on. */
export function edgeValue(averages: StatAverages, stat: EdgeStat): number {
  if (stat === "REB") return averages.reb;
  if (stat === "AST") return averages.ast;
  if (stat === "PRA") return averages.pts + averages.reb + averages.ast;
  return averages.pts;
}

/** Who leads in season points, and that lead as a share of the two totals. A tie is left out. */
export function scoringEdge(awayPts: number, homePts: number): { side: "away" | "home"; margin: number; share: number } | null {
  const total = awayPts + homePts;
  if (total <= 0 || awayPts === homePts) return null;
  if (awayPts > homePts) return { side: "away", margin: awayPts - homePts, share: awayPts / total };
  return { side: "home", margin: homePts - awayPts, share: homePts / total };
}

/**
 * How far a centered bar should reach, from the league-rank gap.
 * 1 is best, so the fill grows toward the lower rank. Equal ranks draw nothing.
 * `width` is a percent of the leading half: 8 is a tick, 100 fills that half.
 */
export function rankBar(awayRank: number, homeRank: number): { side: "away" | "home"; width: number } | null {
  if (awayRank === homeRank) return null;
  const width = Math.min(100, Math.max(8, (Math.abs(awayRank - homeRank) / 28) * 100));
  return { side: awayRank < homeRank ? "away" : "home", width };
}
