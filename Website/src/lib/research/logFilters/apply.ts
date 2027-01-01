import type { StatId } from "@/data/types";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON } from "@/lib/season";
import { computeHitRate } from "../hitRate";
import { MIN_STAND_OUT_SAMPLE } from "../standOuts/standOut";
import { statValues, type BoxScoreStats } from "../stats";
import { teammatePlayed, teammateSat } from "../teammates";
import { THIS_SEASON, chipOn, isOpenRange, parseRangeToken, rankWindowOf, sameSeasons, type ChipRange, type LogFilterChoice, type SeasonScope } from "./choice";
import { RANGE_BY_ID, RANGE_DEFS, REST, SPLIT_BY_ID, SPLIT_DEFS, SUGGESTED_IDS, opponentOf, type FilterChip, type LogGame, type MissedNight } from "./definitions";
import { outOf, withOf } from "./teammates";
import { chipValue, spanOf, withRankWindow } from "./values";

function inRange(value: number | null, range: ChipRange): boolean {
  if (value === null) return false;
  if (range.lo !== null && value < range.lo) return false;
  if (range.hi !== null && value > range.hi) return false;
  return true;
}

/** The ranges that can remove a game. One with no bound cannot. */
function setRanges(chips: readonly string[]): ChipRange[] {
  return chips.flatMap((chip) => {
    const range = parseRangeToken(chip);
    return range && !isOpenRange(range) ? [range] : [];
  });
}

/** True when the game matches every chip that is not a range. */
function passesSplits(game: LogGame, chips: readonly string[]): boolean {
  const places = chips.filter((chip) => chip === "home" || chip === "away");
  const kinds = chips.filter((chip) => chip === "regular" || chip === "playoffs");
  const margins = chips.filter((chip) => chip === "blowout" || chip === "noblowout");
  const rests = chips.filter((chip) => (REST as readonly string[]).includes(chip));
  const opponents = chips.flatMap((chip) => {
    const abbr = opponentOf(chip);
    return abbr ? [abbr] : [];
  });
  const outs = chips.flatMap((chip) => {
    const id = outOf(chip);
    return id ? [id] : [];
  });
  const withs = chips.flatMap((chip) => {
    const id = withOf(chip);
    return id ? [id] : [];
  });
  if (places.length > 0 && !places.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (kinds.length > 0 && !kinds.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (margins.length > 0 && !margins.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (rests.length > 0 && !rests.some((chip) => (chip === "b2b" ? game.restDays === 0 : chip === "rest1" ? game.restDays === 1 : game.restDays >= 2))) return false;
  if (opponents.length > 0 && !opponents.includes(game.opponentAbbr)) return false;
  if (outs.length > 0 && !outs.every((id) => teammateSat(game, id))) return false;
  if (withs.length > 0 && !withs.every((id) => teammatePlayed(game, id))) return false;
  return true;
}

function passes(game: LogGame, chips: readonly string[]): boolean {
  return passesSplits(game, chips) && setRanges(chips).every((range) => inRange(chipValue(game, range.id), range));
}

/**
 * Games left out only because a set range had no figure to read, and which
 * ranges those were. A game some other filter removed is not counted.
 */
export function unansweredGames(games: readonly LogGame[], chips: readonly string[]): { count: number; ids: string[] } {
  const ranges = setRanges(chips);
  const ids = new Set<string>();
  let count = 0;
  for (const game of games) {
    const read = ranges.map((range) => ({ range, value: chipValue(game, range.id) }));
    const blank = read.filter(({ value }) => value === null);
    if (blank.length === 0 || !passesSplits(game, chips) || read.some(({ range, value }) => value !== null && !inRange(value, range))) continue;
    count += 1;
    for (const { range } of blank) ids.add(range.id);
  }
  return { count, ids: ranges.map((range) => range.id).filter((id) => ids.has(id)) };
}

function missesAnswer(chips: readonly string[]): boolean {
  return chips.every((chip) => {
    const range = parseRangeToken(chip);
    return chip === "home" || chip === "away" || opponentOf(chip) !== null || (range !== null && isOpenRange(range));
  });
}

function scopeGames<T>(current: readonly T[], prior: readonly T[], older: readonly T[], scope: SeasonScope): T[] {
  return [...(scope.includes(OLDER_SEASON) ? older : []), ...(scope.includes(PRIOR_SEASON) ? prior : []), ...(scope.includes(DEFAULT_SEASON) ? current : [])];
}

export interface FilteredLog<T, M> {
  games: T[];
  missed: M[];
  /** What the empty chart says. Null when there are games to draw. */
  empty: string | null;
}

/**
 * The games the chart draws for one choice.
 *
 * The selected seasons are joined oldest first, then the newest count is kept.
 * A miss stays only when 26/27 is on, every chip can be answered from that
 * night, and it matches. A range with a bound set drops misses. Older
 * seasons have none.
 */
export function applyLogFilters<T extends LogGame, M extends MissedNight>(
  current: readonly T[],
  prior: readonly T[],
  missed: readonly M[],
  choice: LogFilterChoice,
  older: readonly T[] = [],
): FilteredLog<T, M> {
  const window = rankWindowOf(choice);
  const pool = scopeGames(current, prior, older, choice.scope).map((game) => withRankWindow(game, window));
  const matched = pool.filter((game) => passes(game, choice.chips));
  const games = choice.count === "all" ? matched : matched.slice(-choice.count);
  const empty = games.length > 0 ? null : pool.length === 0 && sameSeasons(choice.scope, THIS_SEASON) && choice.chips.length === 0 ? "No completed games yet." : "No matching games.";
  if (games.length === 0 || !choice.scope.includes(DEFAULT_SEASON) || !missesAnswer(choice.chips)) return { games, missed: [], empty };
  const fitting = missed.filter((game) => passes({ ...game, restDays: 0, min: 0, fga: 0, usg: null, teammatesOut: [], oppRanks: { dvp: null } }, choice.chips));
  if (choice.count === "all") return { games, missed: fitting, empty };
  const first = games[0]?.date ?? "";
  const last = games[games.length - 1]?.date ?? "";
  return { games, missed: fitting.filter((game) => game.date >= first && game.date <= last), empty };
}

function chipFromRange(def: (typeof RANGE_DEFS)[number]): FilterChip {
  return { id: def.id, label: def.label, aliases: def.aliases, group: def.group, range: def.range, ...(def.section ? { section: def.section } : {}) };
}

/** The chips this pool can fill. A split no game matches is left out, unless it is on. A chip that is on stays and is marked when no game can answer it. */
export function availableChips(games: readonly LogGame[], tonight: string | null = null, active: readonly string[] = []): FilterChip[] {
  const chips: FilterChip[] = [];
  if (tonight) chips.push({ id: `opp:${tonight}`, label: "H2H", aliases: ["h2h", "head to head", tonight.toLowerCase()], group: "splits" });
  for (const def of SPLIT_DEFS) {
    if (chipOn(active, def.id) || games.some(def.test)) chips.push({ id: def.id, label: def.label, aliases: def.aliases, group: "splits" });
  }
  for (const def of RANGE_DEFS) {
    const span = spanOf(games, def.id);
    const filled = span !== null && !(def.id === "fg3a" && span.hi <= 0);
    if (filled) chips.push(chipFromRange(def));
    else if (chipOn(active, def.id)) chips.push(span ? chipFromRange(def) : { ...chipFromRange(def), noData: true });
  }
  return chips;
}

/** The Suggested list, each chip the same filter as its home tab. A ranking says whose it is. */
export function suggestedChips(chips: readonly FilterChip[], tonight: string | null): FilterChip[] {
  const byId = new Map(chips.map((chip) => [chip.id, chip]));
  return SUGGESTED_IDS.flatMap((id) => {
    const chip = byId.get(id === "h2h" ? `opp:${tonight}` : id);
    return chip ? [{ ...chip, label: RANGE_BY_ID.get(id)?.suggested ?? chip.label }] : [];
  });
}

export interface CellFlags {
  "data-log-cell": "";
  "data-home": "0" | "1";
  "data-opp": string;
  "data-rest": "0" | "1" | "2";
  "data-miss": "0" | "1";
  "data-out": string;
  "data-with": string;
}

function bit(on: boolean): "0" | "1" {
  return on ? "1" : "0";
}

/** The marks a chart column needs so a checked filter can hide the games it excludes. */
export function cellFlags(game: Pick<LogGame, "isHome" | "opponentAbbr" | "restDays" | "teammatesOut" | "teammatesWith">, missed = false): CellFlags {
  return {
    "data-log-cell": "",
    "data-home": bit(game.isHome),
    "data-opp": game.opponentAbbr,
    "data-rest": game.restDays <= 0 ? "0" : game.restDays === 1 ? "1" : "2",
    "data-miss": bit(missed),
    "data-out": missed ? "" : game.teammatesOut.join(" "),
    "data-with": missed ? "" : (game.teammatesWith ?? []).join(" "),
  };
}

/** The rate to print. Null below five decided games, and null when nothing was decided. */
export function filteredRate<T extends BoxScoreStats>(games: readonly T[], stat: StatId, line: number): number | null {
  const hit = computeHitRate(statValues(games, stat), line);
  return hit.total >= MIN_STAND_OUT_SAMPLE && hit.rate !== null ? hit.rate : null;
}
