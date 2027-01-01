import { gradeRank } from "@/lib/research/grades";
import { isOut, orderUnlined } from "@/lib/research/injuryMark";
import type { BoardFilters, BoardSort, BoardSortKey } from "./boardFilters";
import { sampleView, type BoardSample } from "./boardSample";
import { PERFORMER_COUNT, PERFORMER_MIN_SAMPLE, topPerformers, type BoardRow, type BoardStat } from "./playerBoard";

/** One row of the board: a player on one stat over one sample. */
export interface BoardProp extends BoardRow {
  key: string;
  on: BoardStat;
  /** Higher comes first in a search. Rows of the same rank keep their order or follow the sort. */
  rank: number;
}

export interface BoardList {
  /** Listed at once. */
  shown: BoardProp[];
  /** Players without a line, folded under the rest. Empty when nobody has a line. */
  folded: BoardProp[];
  /** How many rows have a line. */
  props: number;
}

/** How many rows the board draws at a time. */
export const BOARD_BATCH = 60;

export function boardPropKey(playerId: string, stat: BoardStat): string {
  return `${playerId}:${stat}`;
}

function propOf(row: BoardRow, stat: BoardStat, sample: BoardSample, rank: number): BoardProp | null {
  const view = row.byStat[stat];
  return view ? { ...row, ...sampleView(view, row.log, stat, sample, row.more), key: boardPropKey(row.id, stat), on: stat, rank } : null;
}

/** A player's posted props among `stats`, or one row without a line when he has none. */
export function playerProps(row: BoardRow, stats: readonly BoardStat[], sample: BoardSample, rank = 0): BoardProp[] {
  const lined = stats.flatMap((stat) => (row.byStat[stat]?.line != null ? (propOf(row, stat, sample, rank) ?? []) : []));
  if (lined.length > 0) return lined;
  const bare = stats[0] ? propOf(row, stats[0], sample, rank) : null;
  return bare ? [bare] : [];
}

export function inBoardGames<T extends Pick<BoardRow, "gameId">>(rows: readonly T[], games: readonly string[]): readonly T[] {
  if (games.length === 0) return rows;
  const ticked = new Set(games);
  return rows.filter((row) => ticked.has(row.gameId));
}

/** A figure where higher is the descending end. Null is missing. */
const FIGURE: Record<Exclude<BoardSortKey, "player">, (row: BoardRow) => number | null> = {
  line: (row) => row.line,
  hitRate: (row) => row.rate,
  def: (row) => row.defenseRank,
  grade: (row) => (row.grade ? -gradeRank(row.grade) : null),
};

/** Rows in the chosen order inside each rank. A missing value stays last either way. */
export function sortBoardProps(rows: readonly BoardProp[], sort: BoardSort | null): BoardProp[] {
  const turn = sort?.direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (a.rank !== b.rank) return b.rank - a.rank;
    if (!sort) return 0;
    if (sort.key === "player") return turn * a.name.localeCompare(b.name);
    const x = FIGURE[sort.key](a);
    const y = FIGURE[sort.key](b);
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return turn * (x - y) || (sort.key === "hitRate" ? (b.total ?? 0) - (a.total ?? 0) : 0);
  });
}

/** Props first and players without one folded under them, those out last. A search keeps its own order. */
export function boardList(rows: readonly BoardProp[], sort: BoardSort | null, { searched = false } = {}): BoardList {
  const sorted = sortBoardProps(rows, sort);
  const lined = sorted.filter((row) => row.line !== null);
  const bare = sorted.filter((row) => row.line === null);
  const custom = sort !== null && (sort.key !== "line" || sort.direction !== "desc");
  const unlined = searched ? bare : orderUnlined(bare, custom);
  if (lined.length === 0) return { shown: unlined, folded: [], props: 0 };
  return { shown: lined, folded: unlined, props: lined.length };
}

/** The board for a set of filters. */
export function boardProps(rows: readonly BoardRow[], { games, stats, sample, sort }: BoardFilters): BoardList {
  return boardList(inBoardGames(rows, games).flatMap((row) => playerProps(row, stats, sample)), sort);
}

/** "84 props", or "12 players" when nobody listed has a line. */
export function boardCount({ shown, props }: BoardList): string {
  const [count, word] = props > 0 || shown.length === 0 ? [props, "prop"] : [shown.length, "player"];
  return `${count.toLocaleString("en-US")} ${word}${count === 1 ? "" : "s"}`;
}

/** Each player's strongest row, in the order the rows came. */
export function bestPerPlayer<T extends { id: string }>(ranked: readonly T[]): T[] {
  const seen = new Set<string>();
  return ranked.filter((row) => !seen.has(row.id) && Boolean(seen.add(row.id)));
}

/** The best hit rates, each player once. */
export function boardPerformers(rows: readonly BoardRow[], { stats, sample }: Pick<BoardFilters, "stats" | "sample">, count = PERFORMER_COUNT): BoardProp[] {
  const props = rows.flatMap((row) => playerProps(row, stats, sample));
  return bestPerPlayer(topPerformers(props, props.length)).slice(0, count);
}

/** Whether a row has enough games behind its rate to be called hot. A player ruled out is not. */
export function isHotProp(row: BoardRow): boolean {
  return !isOut(row.injury) && row.rate !== null && row.bars.length >= PERFORMER_MIN_SAMPLE;
}

/** How many rows to draw so the one at `index` is among them. */
export function batchThrough(index: number): number {
  return Math.max(BOARD_BATCH, Math.ceil((index + 1) / BOARD_BATCH) * BOARD_BATCH);
}
