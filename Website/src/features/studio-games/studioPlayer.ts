import type { Grade, PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { gradeRank } from "@/lib/research/grades";
import { computeHitRate } from "@/lib/research/hitRate";
import { getStatValue } from "@/lib/research/stats";

export interface StudioRosterPlayer {
  id: string;
  name: string;
  position: string;
  teamAbbr: string;
  headshotKey: string | null;
  gameId: string;
  grade: Grade | null;
  hits: number | null;
  sample: number | null;
}

export function filterRoster(roster: readonly StudioRosterPlayer[], gameId: string | null): StudioRosterPlayer[] {
  return gameId ? roster.filter((player) => player.gameId === gameId) : [...roster];
}

/**
 * Highest featured hit rate first, then the better stored grade.
 * A player with no grade or no sample stays at the bottom.
 */
export function compareRoster(a: StudioRosterPlayer, b: StudioRosterPlayer): number {
  const aRanked = ranked(a);
  const bRanked = ranked(b);
  if (aRanked !== bRanked) return aRanked ? -1 : 1;
  if (aRanked && bRanked && a.grade && b.grade && a.hits !== null && b.hits !== null && a.sample && b.sample) {
    const byRate = b.hits / b.sample - a.hits / a.sample;
    if (byRate !== 0) return byRate;
    const byGrade = gradeRank(a.grade) - gradeRank(b.grade);
    if (byGrade !== 0) return byGrade;
  }
  return a.name.localeCompare(b.name);
}

/** Best stored grade first, then the higher hit rate. */
export function compareProps(leftGrade: Grade, leftRate: number | null, rightGrade: Grade, rightRate: number | null): number {
  const byGrade = gradeRank(leftGrade) - gradeRank(rightGrade);
  if (byGrade !== 0) return byGrade;
  return (rightRate ?? -1) - (leftRate ?? -1);
}

/** Posted props in the same order the markets card and the chart use. */
export function orderProps(props: readonly PlayerProp[], log: readonly PlayerGameLogEntry[]): PlayerProp[] {
  return props
    .map((prop) => ({ prop, rate: computeHitRate(log.map((game) => getStatValue(game, prop.stat)), prop.line).rate }))
    .sort((a, b) => compareProps(a.prop.grade, a.rate, b.prop.grade, b.rate))
    .map((entry) => entry.prop);
}

function ranked(player: StudioRosterPlayer): boolean {
  return player.grade !== null && player.hits !== null && player.sample !== null && player.sample > 0;
}

/** Emerald when the defense is soft or this zone shoots at least as well as the median zone on screen. */
export type ZoneTint = "good" | "tough" | "plain";

export function zoneTint(fgPct: number, oppRank: number, field: readonly number[]): ZoneTint {
  if (oppRank >= 20 || fgPct >= median(field)) return "good";
  if (oppRank <= 10) return "tough";
  return "plain";
}

function median(values: readonly number[]): number {
  if (values.length === 0) return Number.POSITIVE_INFINITY;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? Number.POSITIVE_INFINITY;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/** The requested player when they are in the list, otherwise the best stored edge. */
export function resolvePlayer(pool: readonly StudioRosterPlayer[], requested: string | null): string | null {
  if (requested && pool.some((player) => player.id === requested)) return requested;
  return [...pool].sort(compareRoster)[0]?.id ?? null;
}

export interface LogSummary {
  rate: number | null;
  hits: number;
  total: number;
  avg: number;
}

/** Hit rate and mean for the whole log, or its last few games. An empty window is left out. */
export function logWindow(values: readonly number[], line: number, take: number | null): LogSummary | null {
  const sample = take === null ? [...values] : values.slice(-take);
  if (sample.length === 0) return null;
  const hit = computeHitRate(sample, line);
  const avg = sample.reduce((sum, value) => sum + value, 0) / sample.length;
  return { rate: hit.rate, hits: hit.hits, total: hit.total, avg };
}

/** Season means from the log. An empty log is left out. */
export function seasonMeans(log: readonly PlayerGameLogEntry[]): { pts: number; reb: number; ast: number; min: number } | null {
  if (log.length === 0) return null;
  const total = log.reduce(
    (sum, game) => ({ pts: sum.pts + game.pts, reb: sum.reb + game.reb, ast: sum.ast + game.ast, min: sum.min + game.min }),
    { pts: 0, reb: 0, ast: 0, min: 0 },
  );
  const count = log.length;
  return { pts: total.pts / count, reb: total.reb / count, ast: total.ast / count, min: total.min / count };
}

export interface LogBar {
  id: string;
  value: number;
  hit: boolean;
  opponent: string;
  date: string;
}

/** The last ten logged games for one stat. Over means strictly above the line. */
export function lastTenBars(log: readonly PlayerGameLogEntry[], stat: StatId, line: number): LogBar[] {
  return log.slice(-10).map((game) => {
    const value = getStatValue(game, stat);
    return { id: game.id, value, hit: value > line, opponent: game.opponentAbbr, date: game.date };
  });
}
