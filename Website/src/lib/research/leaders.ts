import type { LeaderRow } from "@/data/types";

/** The samples a leaders board ranks by. */
export const LEADER_WINDOWS = ["l5", "l10", "season"] as const;
export type LeaderWindow = (typeof LEADER_WINDOWS)[number];

/** The sample a leaders board opens on, left out of the URL. */
export const DEFAULT_LEADER_WINDOW: LeaderWindow = "l10";

/**
 * The record for one sample window. Season is the stored hit rate.
 * L5 and L10 count the flags already on the row. An empty window is omitted.
 */
export function leaderWindowRecord(row: Pick<LeaderRow, "hits" | "sample" | "lastFive" | "lastTen">, window: LeaderWindow): { hits: number; sample: number } | null {
  if (window === "season") return row.sample > 0 ? { hits: row.hits, sample: row.sample } : null;
  const flags = window === "l5" ? row.lastFive : row.lastTen;
  if (flags.length === 0) return null;
  return { hits: flags.filter(Boolean).length, sample: flags.length };
}
