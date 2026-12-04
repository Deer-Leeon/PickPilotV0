import type { LeaderRow } from "@/data/types";
import { bestPerPlayer, leaderWindowRecord, rankLeaders, selectLeaders, type LeaderFilter, type LeaderWindow, type RankedLeader } from "../leaders";

export interface BroadcastLeadersFilter {
  /** The slate date in view. */
  date: string;
  /** One game, or null for all of them. */
  gameId: string | null;
  /** The search, lower-cased and trimmed. Empty matches every row. */
  needle: string;
  sample: LeaderWindow;
  category: LeaderFilter;
  /** One edge per player. */
  unique: boolean;
}

/**
 * Broadcast Leaders' board: the date's rows (one game's, when chosen) that
 * match the search and have a record over the sample, ranked, then narrowed
 * to the category, or to each player's best edge.
 */
export function broadcastLeaders(rows: readonly LeaderRow[], { date, gameId, needle, sample, category, unique }: BroadcastLeadersFilter): RankedLeader[] {
  const pool = rows.filter((row) => {
    if (row.date !== date) return false;
    if (gameId && row.gameId !== gameId) return false;
    if (needle && !`${row.name} ${row.propLabel} ${row.team.abbr}`.toLowerCase().includes(needle)) return false;
    return leaderWindowRecord(row, sample) !== null;
  });
  const ranked = rankLeaders(pool, sample);
  if (!unique) return selectLeaders(ranked, category);
  const byCategory = category === "ALL" ? ranked : ranked.filter((row) => row.category === category);
  return selectLeaders(bestPerPlayer(byCategory), "ALL");
}
