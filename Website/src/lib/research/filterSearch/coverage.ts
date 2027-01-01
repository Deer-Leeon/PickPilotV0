import type { SeasonYear } from "@/lib/season";
import { chipKey, chipValue, isRankChip, RANGE_BY_ID, withRankWindow, type LogGame, type RankWindow } from "../logFilters";

export type SeasonLogs = readonly { year: SeasonYear; games: readonly LogGame[] }[];

/** The seasons with at least one game that can answer this range. Null for a filter every game answers. */
export function seasonsWithData(token: string, logs: SeasonLogs, window: RankWindow): SeasonYear[] | null {
  const id = chipKey(token);
  if (!RANGE_BY_ID.has(id)) return null;
  return logs.filter(({ games }) => games.some((game) => chipValue(isRankChip(id) ? withRankWindow(game, window) : game, id) !== null)).map(({ year }) => year);
}
