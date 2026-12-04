import type { LeaderCategory, LeaderRow } from "@/data/types";

/** Category filter on the leaders page. "ALL" mixes every category. */
export const LEADER_FILTERS = ["ALL", "PTS", "REB", "AST", "3PM", "COMBO", "TEAM"] as const;
export type LeaderFilter = (typeof LEADER_FILTERS)[number];

export const LEADER_FILTER_LABELS: Record<LeaderFilter, string> = {
  ALL: "All props",
  PTS: "Points",
  REB: "Rebounds",
  AST: "Assists",
  "3PM": "Threes",
  COMBO: "Combos",
  TEAM: "Team lines",
};

/** Rows shown per category. */
export const LEADERS_LIMIT = 12;
/** In the mixed view one player or team may hold at most this many rows, so the board is not one name repeated. */
export const MAX_ROWS_PER_NAME = 2;

export interface RankedLeader {
  rank: number;
  row: LeaderRow;
}

/** The samples a leaders board ranks by, in both designs. */
export const LEADER_WINDOWS = ["l5", "l10", "season"] as const;
export type LeaderWindow = (typeof LEADER_WINDOWS)[number];

/** The sample a leaders board opens on, left out of the URL. */
export const DEFAULT_LEADER_WINDOW: LeaderWindow = "l10";

/**
 * The record for one sample window. Season is the stored hit rate.
 * L5 and L10 count the flags already on the row. An empty window is omitted.
 */
export function leaderWindowRecord(row: LeaderRow, window: LeaderWindow): { hits: number; sample: number } | null {
  if (window === "season") return row.sample > 0 ? { hits: row.hits, sample: row.sample } : null;
  const flags = window === "l5" ? row.lastFive : row.lastTen;
  if (flags.length === 0) return null;
  return { hits: flags.filter(Boolean).length, sample: flags.length };
}

/** The logged mean minus the line, for the window on screen. Team lines have no mean. */
export function leaderWindowEdge(row: LeaderRow, window: LeaderWindow): { average: number; delta: number } | null {
  const average = row.averages?.[window] ?? null;
  if (average === null || row.line === null) return null;
  return { average, delta: average - row.line };
}

/** "+2.7", "-0.4", "0.0". */
export function formatEdgeDelta(delta: number): string {
  const tenths = delta.toFixed(1);
  return delta > 0 ? `+${tenths}` : tenths;
}

/**
 * One row per player: the first, which is the best when the list is already ranked.
 * Team lines all stay.
 */
export function bestPerPlayer(rows: readonly LeaderRow[]): LeaderRow[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (row.target.kind !== "player") return true;
    if (seen.has(row.target.playerId)) return false;
    seen.add(row.target.playerId);
    return true;
  });
}

/** Best window rate first, then the larger sample, then id. Rows with no record sink. */
export function rankLeaders(rows: readonly LeaderRow[], window: LeaderWindow): LeaderRow[] {
  return [...rows].sort((a, b) => {
    const left = leaderWindowRecord(a, window);
    const right = leaderWindowRecord(b, window);
    if (!left && !right) return a.id.localeCompare(b.id);
    if (!left) return 1;
    if (!right) return -1;
    const rate = right.hits / right.sample - left.hits / left.sample;
    if (rate !== 0) return rate;
    if (right.sample !== left.sample) return right.sample - left.sample;
    return a.id.localeCompare(b.id);
  });
}

/**
 * The board for one category. Expects rows already sorted best first
 * (the repository sorts by hit rate, then sample size).
 */
export function selectLeaders(rows: readonly LeaderRow[], filter: LeaderFilter, limit = LEADERS_LIMIT): RankedLeader[] {
  const picked: LeaderRow[] = [];
  const perName = new Map<string, number>();

  for (const row of rows) {
    if (picked.length >= limit) break;
    if (filter === "ALL") {
      const key = `${row.kind}:${row.name}`;
      const count = perName.get(key) ?? 0;
      if (count >= MAX_ROWS_PER_NAME) continue;
      perName.set(key, count + 1);
    } else if (row.category !== (filter satisfies LeaderCategory)) {
      continue;
    }
    picked.push(row);
  }
  return picked.map((row, index) => ({ rank: index + 1, row }));
}
