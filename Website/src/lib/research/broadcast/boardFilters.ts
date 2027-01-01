import type { StatId } from "@/data/types";
import { serializeLogFilters, THIS_SEASON } from "@/lib/research/logFilters";
import type { PropWindow } from "@/lib/research/propWindows";
import { STAT_FAMILIES, STAT_IDS, statGroups } from "@/lib/research/stats";
import { PLAYERS_BOARD_DEFAULTS, PLAYERS_DEFAULT_STAT } from "@/lib/routes";
import { BOARD_SAMPLE_GAMES, boardSampleFor, boardSamples, type BoardSample } from "./boardSample";
import type { BoardRow, BoardStat } from "./playerBoard";
import { statPatch } from "./playersColumn";

const MENU_STATS: readonly BoardStat[] = STAT_IDS;

export const BOARD_SORT_KEYS = ["player", "line", "hitRate", "def", "grade"] as const;
export type BoardSortKey = (typeof BOARD_SORT_KEYS)[number];
export type SortDirection = "asc" | "desc";

export interface BoardSort {
  key: BoardSortKey;
  direction: SortDirection;
}

/** The way a first click sorts: names from A, the best grade, and the highest figure. */
const FIRST_DIRECTION: Record<BoardSortKey, SortDirection> = { player: "asc", line: "desc", hitRate: "desc", def: "desc", grade: "desc" };

export const BOARD_SORT_LABELS: Record<BoardSortKey, string> = { player: "Player", line: "Line", hitRate: "Hit rate", def: "DEF", grade: "Grade" };

export interface BoardFilters {
  /** The ticked games. Empty is the whole night. */
  games: readonly string[];
  /** At least one stat, in the menu's order. */
  stats: readonly BoardStat[];
  sample: BoardSample;
  /** Null is lineup order. The default is the biggest line first. */
  sort: BoardSort | null;
}

/** What one night's board can be filtered by. */
export interface BoardOffer {
  /** Games with players. */
  games: readonly string[];
  stats: readonly BoardStat[];
  samples: readonly BoardSample[];
  graded: boolean;
}

type QueryValue = string | readonly string[] | null | undefined;

/** The address as the board reads it. `game` and `cat` are the keys older links used. */
export interface BoardQuery {
  player?: QueryValue;
  game?: QueryValue;
  cat?: QueryValue;
  games?: QueryValue;
  cats?: QueryValue;
  sample?: QueryValue;
  find?: QueryValue;
  sort?: QueryValue;
}

export type BoardPatch = { games?: string | null; cats?: string | null; sample?: BoardSample | null; find?: string | null; sort?: string | null; game?: null; only?: null; cat?: null };

export function boardOffer(rows: readonly Pick<BoardRow, "gameId" | "byStat" | "log">[]): BoardOffer {
  const stats = MENU_STATS.filter((stat) => rows.some((row) => row.byStat[stat] !== undefined));
  return {
    games: [...new Set(rows.map((row) => row.gameId))],
    stats: stats.length > 0 ? stats : [PLAYERS_DEFAULT_STAT],
    samples: boardSamples(rows),
    graded: rows.some((row) => Object.values(row.byStat).some((view) => view?.grade != null)),
  };
}

function text(value: QueryValue): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function list<T extends string>(value: QueryValue, offered: readonly T[]): T[] {
  const named = new Set(text(value)?.split(",") ?? []);
  return offered.filter((entry) => named.has(entry));
}

/** Every game ticked is the same as none. */
function someGames(games: readonly string[], offered: readonly string[]): string[] {
  return games.length === offered.length ? [] : [...games];
}

/** Biggest line first. */
export const DEFAULT_BOARD_SORT: BoardSort = { key: "line", direction: "desc" };

const sameSort = (a: BoardSort | null, b: BoardSort | null) => a?.key === b?.key && a?.direction === b?.direction;

export function readBoardSort(value: QueryValue, graded = true): BoardSort | null {
  const raw = text(value);
  if (!raw || raw === PLAYERS_BOARD_DEFAULTS.sort) return DEFAULT_BOARD_SORT;
  if (raw === "slate") return null;
  const [name, turned, extra] = raw.split("-");
  const key = BOARD_SORT_KEYS.find((entry) => entry === name);
  if (!key || extra !== undefined || (key === "grade" && !graded)) return DEFAULT_BOARD_SORT;
  if (turned === undefined) return { key, direction: FIRST_DIRECTION[key] };
  return turned === "asc" || turned === "desc" ? { key, direction: turned } : DEFAULT_BOARD_SORT;
}

export function writeBoardSort(sort: BoardSort | null): string | null {
  if (!sort) return "slate";
  if (sameSort(sort, DEFAULT_BOARD_SORT)) return null;
  return sort.direction === FIRST_DIRECTION[sort.key] ? sort.key : `${sort.key}-${sort.direction}`;
}

/** The filters an address asks for. Anything this night cannot answer falls back to the default. */
export function readBoardFilters(query: BoardQuery, offer: BoardOffer): BoardFilters {
  const old = text(query.player) === null;
  const games = list(text(query.games) ?? (old ? query.game : null), offer.games);
  const stats = list(text(query.cats) ?? (old ? query.cat : null), offer.stats);
  return {
    games: someGames(games, offer.games),
    stats: stats.length > 0 ? stats : [PLAYERS_DEFAULT_STAT],
    sample: boardSampleFor(text(query.sample), offer.samples),
    sort: readBoardSort(query.sort, offer.graded),
  };
}

export function readBoardSearch(query: BoardQuery): string {
  return text(query.find) ?? "";
}

/** The whole set of filters as address keys. Defaults and the older keys come off. */
export function writeBoardFilters({ games, stats, sample, sort }: BoardFilters): Required<Omit<BoardPatch, "find">> {
  const cats = stats.join(",");
  return {
    games: games.length > 0 ? games.join(",") : null,
    cats: cats === PLAYERS_BOARD_DEFAULTS.cats || cats === "" ? null : cats,
    sample: sample === PLAYERS_BOARD_DEFAULTS.sample ? null : sample,
    sort: writeBoardSort(sort),
    game: null,
    only: null,
    cat: null,
  };
}

export const DEFAULT_BOARD_FILTERS: BoardFilters = { games: [], stats: [PLAYERS_DEFAULT_STAT], sample: PLAYERS_BOARD_DEFAULTS.sample, sort: DEFAULT_BOARD_SORT };

export function isDefaultBoard(filters: BoardFilters): boolean {
  return Object.values(writeBoardFilters(filters)).every((value) => value === null);
}

/** Another night has other games and players. Stats, sample and sort stay. */
export const BOARD_NIGHT_PATCH = { games: null, find: null } as const;

export function toggleBoardGame(games: readonly string[], id: string, offered: readonly string[]): string[] {
  const next = new Set(games);
  if (!next.delete(id)) next.add(id);
  return someGames(offered.filter((entry) => next.has(entry)), offered);
}

/** Ticks or clears a stat. The last ticked one stays. */
export function toggleBoardStat(stats: readonly BoardStat[], stat: BoardStat, offered: readonly BoardStat[]): readonly BoardStat[] {
  const next = new Set(stats);
  if (!next.delete(stat)) next.add(stat);
  return next.size === 0 ? stats : offered.filter((entry) => next.has(entry));
}

export function onlyBoardStat(stat: BoardStat): BoardStat[] {
  return [stat];
}

export function allBoardStats(offered: readonly BoardStat[]): BoardStat[] {
  return [...offered];
}

/** The menu's groups, holding only the stats on offer. */
export function boardStatGroups(offered: readonly BoardStat[]): { label: string; stats: BoardStat[] }[] {
  return statGroups(offered).map(({ label, stats }) => ({ label, stats }));
}

/** "All games", "BOS @ CHI", "3 games". */
export function gamesLabel(games: readonly string[], labelOf: (id: string) => string): string {
  if (games.length === 0) return "All games";
  return games.length === 1 ? labelOf(games[0]!) : `${games.length} games`;
}

/** "Points", "Points +2". */
export function statsLabel(stats: readonly BoardStat[]): string {
  const first = STAT_FAMILIES[stats[0] ?? PLAYERS_DEFAULT_STAT].label;
  return stats.length > 1 ? `${first} +${stats.length - 1}` : first;
}

/** A click on a heading: sort, reverse, then back to the biggest line first. */
export function nextBoardSort(sort: BoardSort | null, key: BoardSortKey): BoardSort | null {
  const first = FIRST_DIRECTION[key];
  if (sort?.key !== key) return { key, direction: first };
  return sort.direction === first ? { key, direction: first === "asc" ? "desc" : "asc" } : DEFAULT_BOARD_SORT;
}

/** The choices of the sort menu. */
export function boardSortChoices(graded: boolean): { value: string; label: string; sort: BoardSort | null }[] {
  const choices: { value: string; label: string; sort: BoardSort | null }[] = [
    { value: PLAYERS_BOARD_DEFAULTS.sort, label: "Line, high to low", sort: DEFAULT_BOARD_SORT },
    { value: "slate", label: "Lineup order", sort: null },
  ];
  for (const key of BOARD_SORT_KEYS) {
    if (key === "grade" && !graded) continue;
    const first = FIRST_DIRECTION[key];
    for (const direction of [first, first === "asc" ? "desc" : "asc"] as const) {
      const sort = { key, direction };
      if (sameSort(sort, DEFAULT_BOARD_SORT)) continue;
      const way = key === "player" ? (direction === "asc" ? "A to Z" : "Z to A") : key === "grade" ? (direction === "desc" ? "best first" : "worst first") : direction === "desc" ? "high to low" : "low to high";
      choices.push({ value: writeBoardSort(sort)!, label: `${BOARD_SORT_LABELS[key]}, ${way}`, sort });
    }
  }
  return choices;
}

/** The chart's address keys for a sample. Counts the chart has no chip for travel as a filter. */
export function chartSamplePatch(sample: BoardSample): { window: PropWindow | null; filters: string | null } {
  if (sample === "l15" || sample === "l20") return { window: null, filters: serializeLogFilters({ scope: THIS_SEASON, count: BOARD_SAMPLE_GAMES[sample]!, chips: [] }) };
  return { window: sample === "l10" ? null : sample, filters: null };
}

/** The address change that opens a row's chart on its stat and sample, and keeps the board's filters for the way back. */
export function boardRowPatch(filters: BoardFilters, stat: StatId, sample: BoardSample, chart: StatId | null) {
  return { ...writeBoardFilters(filters), ...statPatch(stat, MENU_STATS, chart), ...chartSamplePatch(sample) };
}

/** The address change that leaves a chart for the board. The board's own keys stay as they are. */
export const BOARD_RETURN_PATCH = { player: null, game: null, only: null, stat: null, cat: null, line: null, q: null, window: null, filters: null } as const;
