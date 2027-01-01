import type { StatId } from "@/data/types";
import { yesNoRate } from "./propWording";
import { isCoreStat, isYesNo, PART_LABELS, STAT_FAMILIES, statValues, type BoxScoreStats, type StatPart } from "./stats";

export interface LogTable {
  columns: { key: StatPart; label: string }[];
  /** The heading of the stat's own value, or null when a column already shows it. */
  total: string | null;
}

const CORE: readonly StatPart[] = ["pts", "reb", "ast", "threes"];

/** The game log's columns: the counts behind the chosen stat. */
export function logTable(stat: StatId): LogTable {
  const { components, kind, shortLabel } = STAT_FAMILIES[stat];
  const keys = isCoreStat(stat) ? CORE : components;
  const columns = keys.map((key) => ({ key, label: PART_LABELS[key] }));
  if (isYesNo(stat)) return { columns, total: null };
  return { columns, total: kind === "weighted" ? shortLabel : kind === "count" && !isCoreStat(stat) ? null : "Total" };
}

/** "In 6 of 10" over the newest games. Null without one. */
export function yesNoCount(games: readonly BoxScoreStats[], stat: StatId, count: number | null = null): string | null {
  const all = statValues(games, stat);
  const values = count === null ? all : all.slice(-count);
  return values.length === 0 ? null : yesNoRate(values.filter((value) => value > 0).length, values.length);
}
