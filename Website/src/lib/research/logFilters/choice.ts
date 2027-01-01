import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import type { RankWindow } from "../oppFilterRanks";
import { RANGE_BY_ID, RANK_SCALE, SPLIT_BY_ID, isRankChip, opponentOf, type FilterChip } from "./definitions";
import { setTeammateSide, teammateOf } from "./teammates";

/** The seasons the chart draws from, oldest first. 26/27 alone is the default. */
export type SeasonScope = readonly SeasonYear[];

/** How many of the newest matching games to keep. All keeps every one. */
export type GameCount = number | "all";

export interface LogFilterChoice {
  scope: SeasonScope;
  count: GameCount;
  chips: readonly string[];
  /** How many recent games a ranking uses. Missing reads as All. */
  rankWindow?: RankWindow;
}

/** 26/27 only. */
export const THIS_SEASON: SeasonScope = [DEFAULT_SEASON];

/** 25/26 only. The chart shortcut still writes `window=prior`. */
export const LAST_SEASON: SeasonScope = [PRIOR_SEASON];

/** Every saved season, oldest first. Head to head uses this pool. */
export const ALL_CHART_SEASONS: SeasonScope = [OLDER_SEASON, PRIOR_SEASON, DEFAULT_SEASON];

export const DEFAULT_LOG_FILTER: LogFilterChoice = { scope: THIS_SEASON, count: 10, chips: [], rankWindow: "all" };

export function rankWindowOf(choice: Pick<LogFilterChoice, "rankWindow">): RankWindow {
  return choice.rankWindow ?? "all";
}

/** True when both lists name the same seasons, in the same order. */
export function sameSeasons(a: SeasonScope, b: SeasonScope): boolean {
  return a.length === b.length && a.every((year, index) => year === b[index]);
}

/** Known seasons, oldest first. An empty list falls back to 26/27. */
export function seasonsOf(years: readonly number[]): SeasonScope {
  const on = new Set(years);
  const next = ([OLDER_SEASON, PRIOR_SEASON, DEFAULT_SEASON] as const).filter((year) => on.has(year));
  return next.length > 0 ? next : THIS_SEASON;
}

/** Turns a season on or off. The last season on stays on. */
export function toggleSeason(scope: SeasonScope, year: SeasonYear): SeasonScope {
  const on = scope.includes(year);
  if (on && scope.length === 1) return scope;
  return seasonsOf(on ? scope.filter((item) => item !== year) : [...scope, year]);
}

/** This season's last 10 games, with no chips on. */
export function isDefaultLogFilter(choice: LogFilterChoice): boolean {
  return sameSeasons(choice.scope, DEFAULT_LOG_FILTER.scope) && choice.count === DEFAULT_LOG_FILTER.count && choice.chips.length === 0 && rankWindowOf(choice) === "all";
}

export interface ChipRange {
  id: string;
  lo: number | null;
  hi: number | null;
}

const RANGE_TOKEN = /^([A-Za-z][A-Za-z0-9]*):(-?\d+(?:\.\d+)?)?~(-?\d+(?:\.\d+)?)?$/;

export function parseRangeToken(token: string): ChipRange | null {
  const match = RANGE_TOKEN.exec(token);
  if (!match || !RANGE_BY_ID.has(match[1]!)) return null;
  const lo = match[2] === undefined ? null : Number(match[2]);
  const hi = match[3] === undefined ? null : Number(match[3]);
  if ((lo !== null && !Number.isFinite(lo)) || (hi !== null && !Number.isFinite(hi))) return null;
  return { id: match[1]!, lo, hi };
}

export function rangeToken(id: string, lo: number | null, hi: number | null): string {
  return `${id}:${lo === null ? "" : String(lo)}~${hi === null ? "" : String(hi)}`;
}

/** True when the range lets every game through: no bound at all, or a ranking from #1 to #30. */
export function isOpenRange(range: ChipRange): boolean {
  if (range.lo === null && range.hi === null) return true;
  return isRankChip(range.id) && (range.lo ?? RANK_SCALE.lo) <= RANK_SCALE.lo && (range.hi ?? RANK_SCALE.hi) >= RANK_SCALE.hi;
}

/** One spelling for each range. A full ranking is open, and a ranking cut on one side names both ends. */
export function tidyRange(range: ChipRange): string {
  if (isOpenRange(range)) return rangeToken(range.id, null, null);
  return isRankChip(range.id) ? rangeToken(range.id, range.lo ?? RANK_SCALE.lo, range.hi ?? RANK_SCALE.hi) : rangeToken(range.id, range.lo, range.hi);
}

export function chipKey(token: string): string {
  const mate = teammateOf(token);
  if (mate) return `mate:${mate.id}`;
  return parseRangeToken(token)?.id ?? token;
}

export function chipOn(chips: readonly string[], id: string): boolean {
  const mate = teammateOf(id);
  if (mate) return chips.some((chip) => chip === id);
  return chips.some((chip) => chip === id || chipKey(chip) === id);
}

export function rangeOn(chips: readonly string[], id: string): ChipRange | null {
  for (const chip of chips) {
    const range = parseRangeToken(chip);
    if (range?.id === id) return range;
  }
  return null;
}

function familyOf(id: string): readonly string[] {
  const mate = teammateOf(id);
  if (mate) return [`mate:${mate.id}`];
  return SPLIT_BY_ID.get(id)?.family ?? [id];
}

function formatBound(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** The words on an active chip, including its range. */
export function activeChipLabel(token: string, chips: readonly FilterChip[], tonight: string | null = null): string {
  const range = parseRangeToken(token);
  if (range) {
    const name = RANGE_BY_ID.get(range.id)?.label ?? range.id;
    const rank = RANGE_BY_ID.get(range.id)?.range === "rank";
    const mark = (value: number) => (rank ? `#${formatBound(value)}` : formatBound(value));
    if (range.lo !== null && range.hi !== null) return `${name} ${mark(range.lo)}–${mark(range.hi)}`;
    if (range.lo !== null) return `${name} ${mark(range.lo)}+`;
    if (range.hi !== null) return `${name} ${mark(range.hi)} and under`;
    return name;
  }
  if (tonight && token === `opp:${tonight}`) return "H2H";
  const opponent = opponentOf(token);
  return chips.find((chip) => chip.id === token)?.label ?? SPLIT_BY_ID.get(token)?.label ?? (opponent ? `vs ${opponent}` : token);
}

/** Turns a chip on, or off when it was already on. One choice from each family stays. A range starts open and removes nothing. */
export function toggleChip(choice: LogFilterChoice, id: string): LogFilterChoice {
  const mate = teammateOf(id);
  if (mate) return setTeammateSide(choice, mate.id, chipOn(choice.chips, id) ? "any" : mate.side);
  if (chipOn(choice.chips, id)) return { ...choice, chips: choice.chips.filter((chip) => chipKey(chip) !== id) };
  return turnOn(choice, RANGE_BY_ID.has(id) ? rangeToken(id, null, null) : id);
}

/** Puts one saved token on, in place of the same chip or its opposite. */
export function turnOn(choice: LogFilterChoice, token: string): LogFilterChoice {
  const mate = teammateOf(token);
  if (mate) return setTeammateSide(choice, mate.id, mate.side);
  const family = new Set(familyOf(chipKey(token)));
  return { ...choice, chips: [...choice.chips.filter((chip) => !family.has(chipKey(chip))), token] };
}

/** Sets the range on a chip that is already on. */
export function setChipRange(choice: LogFilterChoice, id: string, lo: number | null, hi: number | null): LogFilterChoice {
  if (!RANGE_BY_ID.has(id)) return choice;
  const nextLo = lo !== null && hi !== null && lo > hi ? hi : lo;
  const nextHi = lo !== null && hi !== null && lo > hi ? lo : hi;
  const kept = choice.chips.filter((chip) => chipKey(chip) !== id);
  return { ...choice, chips: [...kept, tidyRange({ id, lo: nextLo, hi: nextHi })] };
}

export function chipLabel(id: string, chips: readonly FilterChip[]): string {
  return activeChipLabel(id, chips);
}
