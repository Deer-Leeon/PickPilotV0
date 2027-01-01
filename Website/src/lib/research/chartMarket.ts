import type { PlayerProp, PlayerResearch, StatId } from "@/data/types";
import { defaultCustomLine, readCustomLine } from "./customLine";
import { getStatValue, inMenuOrder, isCoreStat, isStatId, isYesNo, STAT_IDS, statGames, TAB_STATS, type BoxScoreStats } from "./stats";
import { researchForStat } from "./statDefense";

export interface ChartLine {
  stat: StatId;
  line: number;
}

export interface ChartMarket extends ChartLine {
  /** Null on a custom line. */
  prop: PlayerProp | null;
  /** Where a custom line starts. Null on a posted one. */
  start: number | null;
}

type Logs = Pick<PlayerResearch, "props" | "gameLog" | "priorLog"> & { olderLog?: PlayerResearch["olderLog"] };

const current = (games: readonly BoxScoreStats[]) => games.some((game) => typeof game.tov === "number" || typeof game.stl === "number");
const olderOf = (logs: Logs) => logs.olderLog ?? [];

/** The stats a player's files can chart: the first eight, and every other one he has a game or a line for. */
export function chartStats({ props, gameLog, priorLog, olderLog }: Logs): StatId[] {
  const older = olderLog ?? [];
  // Older files filled missing free throws and fouls with zero.
  if (!current(gameLog) && !current(priorLog) && !current(older)) return STAT_IDS.filter((stat) => isCoreStat(stat) || props.some((prop) => prop.stat === stat));
  return STAT_IDS.filter((stat) => isCoreStat(stat) || props.some((prop) => prop.stat === stat) || gameLog.some((game) => getStatValue(game, stat) !== null) || priorLog.some((game) => getStatValue(game, stat) !== null) || older.some((game) => getStatValue(game, stat) !== null));
}

/** The market a chart opens on: his featured prop, or points. */
export function defaultChartStat(featured: StatId | null | undefined): StatId {
  return featured ?? "PTS";
}

/** The stat in the address when it is on offer, else the player's default. A missing line keeps the stat. */
export function chartStat(query: { stat?: string | null; cat?: string | null }, offered: readonly StatId[], featured: StatId | null | undefined): StatId {
  const pick = (value: string | null | undefined) => (isStatId(value) && offered.includes(value) ? value : undefined);
  return pick(query.stat) ?? pick(query.cat) ?? defaultChartStat(featured);
}

/** The posted prop for the stat, or a custom line. Null when there is neither a line nor a game. */
export function chartMarket({ props, gameLog, priorLog, olderLog }: Logs, stat: StatId, custom?: string | null): ChartMarket | null {
  const prop = props.find((entry) => entry.stat === stat);
  if (prop) return { stat, line: prop.line, prop, start: null };
  const start = defaultCustomLine(gameLog, priorLog, stat, olderLog ?? []);
  if (start === null) return null;
  const line = isYesNo(stat) ? start : (readCustomLine(custom) ?? start);
  return { stat, line, prop: null, start };
}

/** The research as one stat reads it: only games with a value, and each opponent ranked against that stat. */
export function chartResearch<T extends Pick<PlayerResearch, "gameLog" | "priorLog" | "upcoming"> & { olderLog?: PlayerResearch["olderLog"] }>(research: T, stat: StatId): T {
  const ranked = researchForStat(research, stat);
  const older = ranked.olderLog ?? [];
  return isCoreStat(stat) ? ranked : { ...ranked, gameLog: statGames(ranked.gameLog, stat), priorLog: statGames(ranked.priorLog, stat), olderLog: statGames(older, stat) };
}

/** The stats the chart offers one player: every stat on the night once his file carries the newer counts. */
export function offeredChartStats(research: Logs, night: readonly StatId[]): StatId[] {
  const own = chartStats(research);
  return current(research.gameLog) || current(research.priorLog) || current(olderOf(research)) ? inMenuOrder([...own, ...night]) : own;
}

/** The four main stats and the rest, as the tab row splits them. */
export function splitChartStats(offered: readonly StatId[]): { main: StatId[]; rest: StatId[] } {
  return { main: TAB_STATS.filter((stat) => offered.includes(stat)), rest: offered.filter((stat) => !TAB_STATS.includes(stat)) };
}
