import type { Grade, PlayerGameLogEntry, PlayerProp, SlateDate, SlateGamePlayers, StatId } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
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

/** Everyone listed for the date's games, starters then bench, away side first. */
export function studioRoster(slate: readonly SlateGamePlayers[], date: string): StudioRosterPlayer[] {
  return slate
    .filter(({ game }) => game.date === date)
    .flatMap(({ game, rosters }) =>
      [rosters.away, rosters.home].flatMap((side) =>
        [...side.starters, ...side.bench].map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          position: entry.player.position,
          teamAbbr: side.team.abbr,
          headshotKey: entry.player.headshotKey,
          gameId: game.id,
          grade: entry.featuredProp?.grade ?? null,
          hits: entry.featuredHits?.hits ?? null,
          sample: entry.featuredHits?.total ?? null,
        })),
      ),
    );
}

/** The featured prop's hit rate, or null with no sample. */
export function rosterHitRate(player: StudioRosterPlayer): number | null {
  return player.sample && player.hits !== null ? player.hits / player.sample : null;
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

/** The market to chart: the requested one when it is posted, otherwise the best of the ordered list. */
export function pickProp(ordered: readonly PlayerProp[], stat: StatId | null): PlayerProp | null {
  return ordered.find((prop) => prop.stat === stat) ?? ordered[0] ?? null;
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

type Query = Record<string, string | string[] | undefined>;

/**
 * What the Players URL asks for: the date (tonight unless another slate date
 * is given), the game filter when it is on that date, and the player in front.
 * The page and its Stand Outs route read the URL through this, so they agree.
 */
export function resolveStudioPlayers(dates: readonly SlateDate[], slate: readonly SlateGamePlayers[], query: Query) {
  const requestedDate = typeof query.date === "string" ? query.date : undefined;
  const selectedDate = requestedDate && dates.some((entry) => entry.date === requestedDate) ? requestedDate : defaultSlateDate(dates);
  const night = slate.filter((entry) => entry.game.date === selectedDate);
  const roster = studioRoster(slate, selectedDate);
  const gameId = typeof query.game === "string" && night.some((entry) => entry.game.id === query.game) ? query.game : null;
  const playerId = resolvePlayer(filterRoster(roster, gameId), typeof query.player === "string" ? query.player : null);
  return { selectedDate, night, roster, gameId, playerId };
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
