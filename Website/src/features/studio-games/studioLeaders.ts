import type { LeaderCategory, LeaderRow } from "@/data/types";
import { gradeRank } from "@/lib/research/grades";
import { leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";

export const STUDIO_MARKETS = ["ALL", "PTS", "REB", "AST", "3PM", "COMBO"] as const;
export type StudioMarket = (typeof STUDIO_MARKETS)[number];

export const STUDIO_MARKET_LABELS: Record<StudioMarket, string> = {
  ALL: "All Props",
  PTS: "PTS",
  REB: "REB",
  AST: "AST",
  "3PM": "3PM",
  COMBO: "Combos",
};

/**
 * Highest hit rate first, then the better stored grade, then the better price.
 * A window with no record is left out.
 */
export function rankStudioLeaders(rows: readonly LeaderRow[], window: LeaderWindow): LeaderRow[] {
  return rows
    .flatMap((row) => {
      const record = leaderWindowRecord(row, window);
      return record && record.sample > 0 ? [{ row, rate: record.hits / record.sample }] : [];
    })
    .sort((left, right) => {
      if (left.rate !== right.rate) return right.rate - left.rate;
      const byGrade = gradeScore(left.row) - gradeScore(right.row);
      if (byGrade !== 0) return byGrade;
      return right.row.price - left.row.price;
    })
    .map((entry) => entry.row);
}

function gradeScore(row: LeaderRow): number {
  return row.grade ? gradeRank(row.grade) : Number.POSITIVE_INFINITY;
}

export function matchesMarket(category: LeaderCategory, market: StudioMarket): boolean {
  return market === "ALL" || category === market;
}
