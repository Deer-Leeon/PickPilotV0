import type { Grade, OppRanks, StatId } from "@/data/types";
import { gradeRank } from "@/lib/research/grades";
import { defenseRank } from "@/lib/research/statDefense";
import { STAT_FAMILIES, getStatValue, statGames, statValues, type BoxScoreStats } from "@/lib/research/stats";

export type PropLogWindow = "l5" | "l10" | "season";

export interface PropLogGame extends BoxScoreStats {
  id: string;
  date: string;
  opp?: string;
  isHome?: boolean;
}

export interface PropLogPart {
  key: keyof BoxScoreStats;
  value: number;
}

export interface PropLogBar {
  id: string;
  /** Day of the month, from the game date. */
  label: string;
  /** "@ BOS" or "vs MIA". The date when the opponent is missing. */
  matchup: string;
  total: number;
  parts: PropLogPart[];
  /** Strictly over the line. A push is a miss. */
  hit: boolean;
}

const WINDOW_COUNT: Record<PropLogWindow, number> = { l5: 5, l10: 10, season: Number.POSITIVE_INFINITY };

/** The best featured grade on the slate. Ties keep the order the slate already has. */
export function defaultBroadcastPlayer(players: readonly { id: string; grade: Grade | null }[]): string | null {
  let best: { id: string; rank: number } | null = null;
  for (const player of players) {
    if (!player.grade) continue;
    const rank = gradeRank(player.grade);
    if (rank < 0) continue;
    if (!best || rank < best.rank) best = { id: player.id, rank };
  }
  return best?.id ?? players[0]?.id ?? null;
}

/**
 * The opponent's rank against this stat. Older files, without `def`, have a
 * matching rank for only some stats.
 */
export function opponentPropRank(stat: StatId, ranks: OppRanks, def?: string): { rank: number; label: string } | null {
  if (def !== undefined) {
    const rank = stat === "PTS" ? ranks.dvp : (defenseRank(def, stat) ?? null);
    return rank === null ? null : { rank, label: "DEF" };
  }
  const match =
    stat === "PTS"
      ? { rank: ranks.defRtg, label: "DEF" }
      : stat === "3PM"
        ? { rank: ranks.zoneAtb3, label: "3PM" }
        : stat === "REB" || stat === "PR" || stat === "RA" || stat === "PRA"
          ? { rank: ranks.rebAllowed, label: "REB" }
          : null;
  if (!match || typeof match.rank !== "number" || !Number.isFinite(match.rank)) return null;
  return { rank: match.rank, label: match.label };
}

/** Recent games for the chart. The window is a slice of the log, newest games last. */
export function propLogBars(log: readonly PropLogGame[], stat: StatId, line: number, window: PropLogWindow): PropLogBar[] {
  const count = WINDOW_COUNT[window];
  const known = statGames(log, stat);
  const sample = Number.isFinite(count) ? known.slice(-count) : known;
  const { components, kind } = STAT_FAMILIES[stat];
  return sample.map((game) => {
    const total = getStatValue(game, stat) ?? 0;
    const parts: PropLogPart[] =
      components.length > 1 && kind !== "weighted"
        ? components.map((key) => ({ key, value: game[key] ?? 0 }))
        : [{ key: components[0] ?? "pts", value: total }];
    const day = Number(game.date.slice(8, 10));
    const label = Number.isFinite(day) ? String(day) : game.date;
    return {
      id: game.id,
      label,
      matchup: game.opp && typeof game.isHome === "boolean" ? `${game.isHome ? "vs" : "@"} ${game.opp}` : label,
      total,
      parts,
      hit: total > line,
    };
  });
}

/** Mean of the totals in the slice. Null when there are no games. */
export function sliceAverage(totals: readonly number[]): number | null {
  if (totals.length === 0) return null;
  return totals.reduce((sum, value) => sum + value, 0) / totals.length;
}

export interface PropLogAverages {
  seasonAvg: number | null;
  l10Avg: number | null;
  l5Avg: number | null;
  /** Lowest season total. Null when the log is empty. */
  min: number | null;
  /** Highest season total. Null when the log is empty. */
  max: number | null;
}

/**
 * Season, last-10 and last-5 means, plus the season range.
 * A short log still averages the games it has. The line is not part of the mean.
 */
export function summarizePropLog(log: readonly PropLogGame[], stat: StatId, line: number): PropLogAverages {
  void line;
  const totals = statValues(log, stat);
  return {
    seasonAvg: sliceAverage(totals),
    l10Avg: sliceAverage(totals.slice(-10)),
    l5Avg: sliceAverage(totals.slice(-5)),
    min: totals.length === 0 ? null : Math.min(...totals),
    max: totals.length === 0 ? null : Math.max(...totals),
  };
}
