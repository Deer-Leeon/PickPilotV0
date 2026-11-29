import type { StatAverages } from "@/data/types";

export const EDGE_STATS = ["PTS", "REB", "AST", "PRA"] as const;
export type EdgeStat = (typeof EDGE_STATS)[number];

/** The season figure the duel edge and the starting-five summary share. */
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
 * Which side leads, and how far that lead reaches across one half of a centered bar.
 * Lower is the lead when `lowerIsBetter` (turnovers). A tie, or two zeroes, draws nothing.
 */
export function divergingEdge(away: number, home: number, lowerIsBetter = false): { side: "away" | "home"; fill: number } | null {
  if (away === home) return null;
  const peak = Math.max(away, home);
  if (peak <= 0) return null;
  const awayLeads = lowerIsBetter ? away < home : away > home;
  return { side: awayLeads ? "away" : "home", fill: Math.abs(away - home) / peak };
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

export interface FiveSegment {
  position: string;
  side: "away" | "home" | null;
  margin: number;
  /** This margin divided by the largest of the five. A tie is 0. */
  intensity: number;
}

/** Combined starter production, the net, and one segment per position. */
export function startingFiveEdge(pairs: readonly { position: string; away: number; home: number }[]): {
  awayTotal: number;
  homeTotal: number;
  net: { side: "away" | "home"; margin: number } | null;
  segments: FiveSegment[];
} {
  const awayTotal = pairs.reduce((sum, pair) => sum + pair.away, 0);
  const homeTotal = pairs.reduce((sum, pair) => sum + pair.home, 0);
  const netEdge = scoringEdge(awayTotal, homeTotal);
  const edges = pairs.map((pair) => ({ position: pair.position, edge: scoringEdge(pair.away, pair.home) }));
  const peak = Math.max(0, ...edges.map((entry) => entry.edge?.margin ?? 0));
  return {
    awayTotal,
    homeTotal,
    net: netEdge ? { side: netEdge.side, margin: netEdge.margin } : null,
    segments: edges.map((entry) => ({
      position: entry.position,
      side: entry.edge?.side ?? null,
      margin: entry.edge?.margin ?? 0,
      intensity: entry.edge && peak > 0 ? entry.edge.margin / peak : 0,
    })),
  };
}
