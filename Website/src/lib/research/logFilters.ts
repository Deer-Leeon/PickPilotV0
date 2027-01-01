import type { StatId } from "@/data/types";
import { lastName } from "@/lib/format";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import { computeHitRate } from "./hitRate";
import { unpackFilterRanks, type FilterRankKey, type RankWindow } from "./oppFilterRanks";
import type { PropWindow } from "./propWindows";
import { average } from "./sample";
import { MIN_STAND_OUT_SAMPLE } from "./standOuts/standOut";
import { getStatValue, statValues, type BoxScoreStats } from "./stats";
import { teammatePlayed, teammateSat } from "./teammates";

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

export type { RankWindow };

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

/** A played game the filters can read. A log entry satisfies it. */
export interface LogGame {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
  restDays: number;
  min: number;
  pts?: number;
  reb?: number;
  ast?: number;
  fgm?: number;
  fga: number;
  fg3m?: number;
  fg3a?: number;
  fta?: number | null;
  pf?: number | null;
  usg: number | null;
  drives?: number | null;
  timeOfPoss?: number | null;
  postseason?: boolean;
  teamScore?: number | null;
  oppScore?: number | null;
  ranks?: string;
  def?: string;
  rankWindows?: {
    l5: { dvp: number | null; ranks?: string; def?: string };
    l10: { dvp: number | null; ranks?: string; def?: string };
    l15: { dvp: number | null; ranks?: string; def?: string };
  };
  /** Site ids of teammates inside tenure who did not play. */
  teammatesOut: readonly string[];
  /** Site ids of teammates inside tenure who played. Absent on a file packed before F5. */
  teammatesWith?: readonly string[];
  /** Points allowed to his position group, ranked entering that game. Null until the league sample is big enough. */
  oppRanks: { dvp: number | null };
}

/** A night he missed. Home, away and the opponent are all it can answer. */
export interface MissedNight {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
}

export interface FilterChip {
  id: string;
  label: string;
  aliases: readonly string[];
  group: "suggested" | "splits" | "stats" | "ranks";
  /** A ranking or a counting stat. Turning it on opens a range. */
  range?: "rank" | "stat";
}

export interface ChipRange {
  id: string;
  lo: number | null;
  hi: number | null;
}

const PLACE = ["home", "away"] as const;
const SEASON_KIND = ["regular", "playoffs"] as const;
const MARGIN_KIND = ["blowout", "noblowout"] as const;
const REST = ["b2b", "rest1", "rest2"] as const;

const RANGE_DEFS: readonly { id: string; label: string; aliases: readonly string[]; group: FilterChip["group"]; range: "rank" | "stat" }[] = [
  { id: "dvp", label: "Def vs Position", aliases: ["position", "dvp", "rank", "ranking"], group: "ranks", range: "rank" },
  { id: "defRtg", label: "DefRtg", aliases: ["defrtg", "defensive rating", "opp def"], group: "ranks", range: "rank" },
  { id: "pullUp", label: "Pull Up", aliases: ["pull up", "pullup"], group: "ranks", range: "rank" },
  { id: "pace", label: "Pace", aliases: ["pace", "opp pace"], group: "ranks", range: "rank" },
  { id: "fg3aAllow", label: "3PT Att Allowed", aliases: ["3pt att", "threes allowed"], group: "ranks", range: "rank" },
  { id: "ftaAllow", label: "FT Att Allowed", aliases: ["ft att", "free throws allowed"], group: "ranks", range: "rank" },
  { id: "atb3", label: "Above the Break", aliases: ["above the break", "atb"], group: "ranks", range: "rank" },
  { id: "mid", label: "Mid Range", aliases: ["mid range", "midrange"], group: "ranks", range: "rank" },
  { id: "paint", label: "Paint non-RA", aliases: ["paint", "paint non-ra"], group: "ranks", range: "rank" },
  { id: "ra", label: "Restricted Area", aliases: ["restricted area", "rim"], group: "ranks", range: "rank" },
  { id: "min", label: "Minutes", aliases: ["min", "minutes"], group: "stats", range: "stat" },
  { id: "pts", label: "Points", aliases: ["pts", "points"], group: "stats", range: "stat" },
  { id: "ast", label: "Assists", aliases: ["ast", "assists"], group: "stats", range: "stat" },
  { id: "reb", label: "Rebounds", aliases: ["reb", "rebounds"], group: "stats", range: "stat" },
  { id: "usg", label: "USG%", aliases: ["usg", "usage"], group: "stats", range: "stat" },
  { id: "fg", label: "FG%", aliases: ["fg", "fg%", "field goal"], group: "stats", range: "stat" },
  { id: "fga", label: "FGA", aliases: ["fga", "shots", "shot attempts"], group: "stats", range: "stat" },
  { id: "fg3a", label: "3PA", aliases: ["3pa", "three point attempts"], group: "stats", range: "stat" },
  { id: "fg3m", label: "3P", aliases: ["3p", "threes", "3pm"], group: "stats", range: "stat" },
  { id: "fta", label: "FTA", aliases: ["fta", "free throws"], group: "stats", range: "stat" },
  { id: "pf", label: "Fouls", aliases: ["pf", "fouls"], group: "stats", range: "stat" },
  { id: "drives", label: "Drives", aliases: ["drives"], group: "stats", range: "stat" },
  { id: "poss", label: "Time of Possession", aliases: ["possession", "time of possession", "top"], group: "stats", range: "stat" },
  { id: "margin", label: "Win/Loss Margin", aliases: ["margin", "win loss"], group: "splits", range: "stat" },
  { id: "total", label: "Game Total Pts", aliases: ["total", "game total"], group: "splits", range: "stat" },
];

const SPLIT_DEFS: readonly { id: string; label: string; aliases: readonly string[]; family: readonly string[]; test: (game: LogGame) => boolean }[] = [
  { id: "home", label: "Home", aliases: ["home", "vs"], family: PLACE, test: (game) => game.isHome },
  { id: "away", label: "Away", aliases: ["away", "road"], family: PLACE, test: (game) => !game.isHome },
  { id: "regular", label: "Regular Season", aliases: ["regular", "regular season"], family: SEASON_KIND, test: (game) => game.postseason === false },
  { id: "playoffs", label: "Playoffs", aliases: ["playoffs", "postseason"], family: SEASON_KIND, test: (game) => game.postseason === true },
  { id: "b2b", label: "B2B", aliases: ["b2b", "back", "back-to-back", "back to back"], family: ["b2b"], test: (game) => game.restDays === 0 },
  { id: "blowout", label: "Blowout", aliases: ["blowout"], family: MARGIN_KIND, test: (game) => {
    const margin = gameMargin(game);
    return margin !== null && Math.abs(margin) >= 20;
  } },
  { id: "noblowout", label: "No Blowout", aliases: ["no blowout", "close"], family: MARGIN_KIND, test: (game) => {
    const margin = gameMargin(game);
    return margin !== null && Math.abs(margin) < 20;
  } },
];

const RANGE_BY_ID = new Map(RANGE_DEFS.map((def) => [def.id, def]));
const SPLIT_BY_ID = new Map(SPLIT_DEFS.map((def) => [def.id, def]));
const OLD_TOKENS: Record<string, string> = {
  min20: "min:20~",
  min25: "min:25~",
  min30: "min:30~",
  fga10: "fga:10~",
  fga15: "fga:15~",
  usg20: "usg:20~",
  usg25: "usg:25~",
  dvp10: "dvp:1~10",
  dvp20: "dvp:11~20",
  dvp30: "dvp:21~30",
};

const SUGGESTED_IDS = ["min", "dvp", "pace", "defRtg", "usg", "fga", "pullUp", "ra"] as const;

const RANGE_TOKEN = /^([A-Za-z][A-Za-z0-9]*):(-?\d+(?:\.\d+)?)?~(-?\d+(?:\.\d+)?)?$/;

function opponentOf(id: string): string | null {
  const match = /^opp:([A-Za-z]{2,3})$/.exec(id);
  return match ? match[1]!.toUpperCase() : null;
}

function outOf(id: string): string | null {
  const match = /^out:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  return match ? match[1]! : null;
}

function withOf(id: string): string | null {
  const match = /^with:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  return match ? match[1]! : null;
}

/** The teammate a With or Without token names. */
export function teammateOf(id: string): { id: string; side: "with" | "without" } | null {
  const without = outOf(id);
  if (without) return { id: without, side: "without" };
  const withHim = withOf(id);
  return withHim ? { id: withHim, side: "with" } : null;
}

export type TeammateSide = "any" | "with" | "without";

export function teammateSide(chips: readonly string[], id: string): TeammateSide {
  if (chips.includes(`with:${id}`)) return "with";
  if (chips.includes(`out:${id}`)) return "without";
  return "any";
}

/** Sets one teammate to Any, With or Without. The other side for that teammate comes off. */
export function setTeammateSide(choice: LogFilterChoice, id: string, side: TeammateSide): LogFilterChoice {
  const kept = choice.chips.filter((chip) => teammateOf(chip)?.id !== id);
  if (side === "any") return { ...choice, chips: kept };
  return { ...choice, chips: [...kept, side === "with" ? `with:${id}` : `out:${id}`] };
}

function gameMargin(game: Pick<LogGame, "teamScore" | "oppScore">): number | null {
  if (game.teamScore === null || game.teamScore === undefined || game.oppScore === null || game.oppScore === undefined) return null;
  return game.teamScore - game.oppScore;
}

function rankOf(game: LogGame, key: FilterRankKey | "dvp"): number | null {
  if (key === "dvp") return game.oppRanks.dvp;
  if (key === "fg3a") return unpackFilterRanks(game.ranks).fg3a;
  if (key === "fta") return unpackFilterRanks(game.ranks).fta;
  return unpackFilterRanks(game.ranks)[key];
}

/** The figure a range chip reads. Null when that game cannot answer it. */
export function chipValue(game: LogGame, id: string): number | null {
  if (id === "dvp") return game.oppRanks.dvp;
  if (id === "defRtg") return rankOf(game, "defRtg");
  if (id === "pullUp") return rankOf(game, "pullUp");
  if (id === "pace") return rankOf(game, "pace");
  if (id === "fg3aAllow") return rankOf(game, "fg3a");
  if (id === "ftaAllow") return rankOf(game, "fta");
  if (id === "atb3") return rankOf(game, "atb3");
  if (id === "mid") return rankOf(game, "mid");
  if (id === "paint") return rankOf(game, "paint");
  if (id === "ra") return rankOf(game, "ra");
  if (id === "min") return game.min;
  if (id === "pts") return game.pts ?? null;
  if (id === "ast") return game.ast ?? null;
  if (id === "reb") return game.reb ?? null;
  if (id === "usg") return game.usg;
  if (id === "fg") return game.fga > 0 && game.fgm !== undefined ? (game.fgm / game.fga) * 100 : null;
  if (id === "fga") return game.fga;
  if (id === "fg3a") return game.fg3a ?? null;
  if (id === "fg3m") return game.fg3m ?? null;
  if (id === "fta") return game.fta ?? null;
  if (id === "pf") return game.pf ?? null;
  if (id === "drives") return game.drives ?? null;
  if (id === "poss") return game.timeOfPoss ?? null;
  if (id === "margin") return gameMargin(game);
  if (id === "total") {
    if (game.teamScore === null || game.teamScore === undefined || game.oppScore === null || game.oppScore === undefined) return null;
    return game.teamScore + game.oppScore;
  }
  return null;
}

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
  return chips.find((chip) => chip.id === token)?.label ?? opponentOf(token) ?? token;
}

export const RANK_SCALE = { lo: 1, hi: 30 } as const;
export const CHALLENGING_RANGE = { lo: 1, hi: 10 } as const;
export const FAVORABLE_RANGE = { lo: 21, hi: 30 } as const;

/** Step the slider and the typed fields use for this chip. */
export function rangeStep(id: string): number {
  return id === "poss" ? 0.1 : 1;
}

/** True when this chip is an opponent ranking. */
export function isRankChip(id: string): boolean {
  return RANGE_BY_ID.get(id)?.range === "rank";
}

/** The slider's ends. Rankings run from #1 to #30. Stats use the sample. */
export function rangeScale(games: readonly LogGame[], id: string): { lo: number; hi: number; step: number } | null {
  if (isRankChip(id)) return { ...RANK_SCALE, step: 1 };
  const span = spanOf(games, id);
  if (!span) return null;
  return { lo: span.lo, hi: span.hi, step: rangeStep(id) };
}

/** The two handles. An open end sits on the scale. */
export function sliderEnds(range: ChipRange, scale: { lo: number; hi: number }): [number, number] {
  const lo = range.lo ?? scale.lo;
  const hi = range.hi ?? scale.hi;
  return lo <= hi ? [lo, hi] : [hi, lo];
}

/** A typed bound, snapped to the step and kept on the scale. */
export function snapBound(value: number, scale: { lo: number; hi: number; step: number }): number {
  const steps = Math.round((value - scale.lo) / scale.step);
  const snapped = Number((scale.lo + steps * scale.step).toFixed(scale.step < 1 ? 1 : 0));
  return Math.min(scale.hi, Math.max(scale.lo, snapped));
}

/** The ranks the chosen window packed, written onto the fields the filters already read. */
export function withRankWindow<T extends LogGame>(game: T, window: RankWindow): T {
  if (window === "all") return game;
  const pack = game.rankWindows?.[window];
  return { ...game, oppRanks: { ...game.oppRanks, dvp: pack?.dvp ?? null }, ranks: pack?.ranks, def: pack?.def };
}

/** Full span of values in these games. Null when no game can answer the chip. */
export function spanOf(games: readonly LogGame[], id: string): { lo: number; hi: number } | null {
  const values = games.flatMap((game) => {
    const value = chipValue(game, id);
    return value === null ? [] : [value];
  });
  if (values.length === 0) return null;
  return { lo: Math.min(...values), hi: Math.max(...values) };
}

/** Turns a chip on, or off when it was already on. One choice from each family stays. A range starts at the full span. */
export function toggleChip(choice: LogFilterChoice, id: string, games: readonly LogGame[] = []): LogFilterChoice {
  const mate = teammateOf(id);
  if (mate) return setTeammateSide(choice, mate.id, chipOn(choice.chips, id) ? "any" : mate.side);
  const family = new Set(familyOf(id));
  const on = chipOn(choice.chips, id);
  const kept = choice.chips.filter((chip) => chipKey(chip) !== id && !family.has(chipKey(chip)));
  if (on) return { ...choice, chips: kept };
  if (RANGE_BY_ID.has(id)) {
    if (RANGE_BY_ID.get(id)?.range === "rank") return { ...choice, chips: [...kept, rangeToken(id, 1, 30)] };
    const span = spanOf(games, id);
    if (!span) return choice;
    return { ...choice, chips: [...kept, rangeToken(id, span.lo, span.hi)] };
  }
  return { ...choice, chips: [...kept, id] };
}

/** Sets the range on a chip that is already on. */
export function setChipRange(choice: LogFilterChoice, id: string, lo: number | null, hi: number | null): LogFilterChoice {
  if (!RANGE_BY_ID.has(id)) return choice;
  const nextLo = lo !== null && hi !== null && lo > hi ? hi : lo;
  const nextHi = lo !== null && hi !== null && lo > hi ? lo : hi;
  const kept = choice.chips.filter((chip) => chipKey(chip) !== id);
  return { ...choice, chips: [...kept, rangeToken(id, nextLo, nextHi)] };
}

function inRange(value: number | null, range: ChipRange): boolean {
  if (value === null) return false;
  if (range.lo !== null && value < range.lo) return false;
  if (range.hi !== null && value > range.hi) return false;
  return true;
}

function passes(game: LogGame, chips: readonly string[]): boolean {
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
  const ranges = chips.flatMap((chip) => {
    const range = parseRangeToken(chip);
    return range ? [range] : [];
  });
  if (places.length > 0 && !places.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (kinds.length > 0 && !kinds.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (margins.length > 0 && !margins.some((chip) => SPLIT_BY_ID.get(chip)?.test(game))) return false;
  if (rests.length > 0 && !rests.some((chip) => (chip === "b2b" ? game.restDays === 0 : chip === "rest1" ? game.restDays === 1 : game.restDays >= 2))) return false;
  if (opponents.length > 0 && !opponents.includes(game.opponentAbbr)) return false;
  if (outs.length > 0 && !outs.every((id) => teammateSat(game, id))) return false;
  if (withs.length > 0 && !withs.every((id) => teammatePlayed(game, id))) return false;
  if (ranges.some((range) => !inRange(chipValue(game, range.id), range))) return false;
  return true;
}

function missesAnswer(chips: readonly string[]): boolean {
  return chips.every((chip) => chip === "home" || chip === "away" || opponentOf(chip) !== null);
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
 * night, and it matches. A minutes, shots or usage chip drops misses. Older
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
  return { id: def.id, label: def.label, aliases: def.aliases, group: def.group, range: def.range };
}

/** The chips this pool can fill. A split no game matches is left out. */
export function availableChips(games: readonly LogGame[], tonight: string | null = null): FilterChip[] {
  const chips: FilterChip[] = [];
  if (tonight) chips.push({ id: `opp:${tonight}`, label: "H2H", aliases: ["h2h", "head to head", tonight.toLowerCase()], group: "splits" });
  for (const def of SPLIT_DEFS) {
    if (games.some(def.test)) chips.push({ id: def.id, label: def.label, aliases: def.aliases, group: "splits" });
  }
  for (const def of RANGE_DEFS) {
    const span = spanOf(games, def.id);
    if (!span) continue;
    if (def.id === "fg3a" && span.hi <= 0) continue;
    chips.push(chipFromRange(def));
  }
  return chips;
}

/** The Suggested list, each chip the same filter as its home tab. */
export function suggestedChips(chips: readonly FilterChip[], tonight: string | null): FilterChip[] {
  const byId = new Map(chips.map((chip) => [chip.id, chip]));
  const listed: FilterChip[] = [];
  const take = (id: string) => {
    const chip = byId.get(id);
    if (chip) listed.push(chip);
  };
  take("min");
  take("dvp");
  if (tonight) take(`opp:${tonight}`);
  for (const id of SUGGESTED_IDS) {
    if (id === "min" || id === "dvp") continue;
    take(id);
  }
  return listed;
}

/** Lowercase, and treat hyphens as spaces, so "back to back" finds "back-to-back". */
export function foldFilterSearch(text: string): string {
  return text.trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
}

function namesMatch(words: readonly string[], needle: string): boolean {
  return words.some((word) => foldFilterSearch(word).includes(needle));
}

/** The chips whose name or short name contains the query. An empty query keeps the list. */
export function matchChips(chips: readonly FilterChip[], query: string): FilterChip[] {
  const needle = foldFilterSearch(query);
  if (!needle) return [...chips];
  return chips.filter((chip) => namesMatch([chip.label, ...chip.aliases], needle));
}

/** Teammates whose full name, last name or slug contains the query. An empty query keeps the list. */
export function matchTeammates<T extends { id: string; name: string }>(teammates: readonly T[], query: string): T[] {
  const needle = foldFilterSearch(query);
  if (!needle) return [...teammates];
  return teammates.filter((person) => namesMatch([person.name, lastName(person.name), person.id], needle));
}

export function chipLabel(id: string, chips: readonly FilterChip[]): string {
  return activeChipLabel(id, chips);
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

function seasonsFrom(value: string, tokens: readonly string[]): SeasonScope {
  if (tokens.includes("both")) return [PRIOR_SEASON, DEFAULT_SEASON];
  if (tokens.includes("prior")) return LAST_SEASON;
  const match = /(?:^|,)s:((?:2024|2025|2026)(?:,(?:2024|2025|2026))*)/.exec(value);
  if (match) return seasonsOf(match[1]!.split(",").map(Number));
  return THIS_SEASON;
}

function tokensOf(value: string): string[] {
  return value.split(",").map((token) => token.trim()).filter(Boolean);
}

function rankWindowFrom(tokens: readonly string[]): RankWindow {
  const token = tokens.find((item) => item.startsWith("rw:"));
  if (token === "rw:l5" || token === "rw:l10" || token === "rw:l15") return token.slice(3) as RankWindow;
  return "all";
}

function countOf(tokens: readonly string[]): GameCount {
  const token = tokens.find((item) => item.startsWith("n:"));
  if (!token) return 10;
  if (token === "n:all") return 20;
  const count = Number(token.slice(2));
  return Number.isInteger(count) && count >= 1 && count <= 99 ? count : 10;
}

function hasCountToken(tokens: readonly string[]): boolean {
  return tokens.some((token) => token.startsWith("n:"));
}

function namesSeasons(value: string, tokens: readonly string[]): boolean {
  return tokens.includes("both") || tokens.includes("prior") || /(?:^|,)s:/.test(value);
}

function fullSeasonWindow(window: PropWindow): boolean {
  return window === "season" || window === "prior" || window === "h2h";
}

function mappedToken(token: string): string | null {
  if (OLD_TOKENS[token]) return OLD_TOKENS[token]!;
  if (SPLIT_BY_ID.has(token) || token === "rest1" || token === "rest2") return token;
  if (parseRangeToken(token)) return token;
  return null;
}

function chipsOf(tokens: readonly string[]): string[] {
  const chips: string[] = [];
  for (const token of tokens) {
    const mapped = mappedToken(token);
    if (mapped && !chips.some((chip) => chipKey(chip) === chipKey(mapped))) chips.push(mapped);
    const abbr = opponentOf(token);
    if (abbr && !chips.includes(`opp:${abbr}`)) chips.push(`opp:${abbr}`);
    const mate = teammateOf(token);
    if (mate) {
      const next = chips.filter((chip) => teammateOf(chip)?.id !== mate.id);
      next.push(token);
      chips.length = 0;
      chips.push(...next);
    }
  }
  return chips;
}

/** Reads a shareable filter string. An empty or unknown value is the default. */
export function parseLogFilters(value: string | null | undefined): LogFilterChoice {
  if (!value) return { ...DEFAULT_LOG_FILTER, chips: [] };
  const tokens = tokensOf(value);
  return { scope: seasonsFrom(value, tokens), count: countOf(tokens), chips: chipsOf(tokens), rankWindow: rankWindowFrom(tokens) };
}

function chipOrder(id: string): string {
  const abbr = opponentOf(id);
  return abbr ? `opp:${abbr}` : id;
}

/** A shareable string, or null when the choice is this season's last 10 with no chips. A full season writes no count. */
export function serializeLogFilters(choice: LogFilterChoice): string | null {
  const parts: string[] = [];
  if (!sameSeasons(choice.scope, THIS_SEASON)) parts.push(`s:${choice.scope.join(",")}`);
  if (choice.count !== "all" && choice.count !== 10) parts.push(`n:${choice.count}`);
  if (rankWindowOf(choice) !== "all") parts.push(`rw:${rankWindowOf(choice)}`);
  const chips = [...choice.chips].map(chipOrder).sort();
  parts.push(...chips);
  return parts.length > 0 ? parts.join(",") : null;
}

/** The sample one of the chart's five windows is, before any extra chips. */
export function choiceForWindow(window: PropWindow, tonight: string): LogFilterChoice {
  switch (window) {
    case "l5":
      return { scope: THIS_SEASON, count: 5, chips: [], rankWindow: "all" };
    case "l10":
      return { scope: THIS_SEASON, count: 10, chips: [], rankWindow: "all" };
    case "season":
      return { scope: THIS_SEASON, count: "all", chips: [], rankWindow: "all" };
    case "prior":
      return { scope: LAST_SEASON, count: "all", chips: [], rankWindow: "all" };
    case "h2h":
      return { scope: ALL_CHART_SEASONS, count: "all", chips: tonight ? [`opp:${tonight}`] : [], rankWindow: "all" };
  }
}

/** The window chip that matches this sample. Extra chips still leave the sample lit. Null is a custom count. */
export function litWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const opponent = tonight ? `opp:${tonight}` : null;
  if (sameSeasons(choice.scope, ALL_CHART_SEASONS) && choice.count === "all" && opponent && choice.chips.includes(opponent)) return "h2h";
  if (choice.count === 5) return "l5";
  if (choice.count === 10) return "l10";
  if (sameSeasons(choice.scope, LAST_SEASON) && choice.count === "all") return "prior";
  if (choice.count === "all") return "season";
  return null;
}

/** True when the choice is exactly that window, so the URL can keep the window and drop the filter string. */
export function exactWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const lit = litWindow(choice, tonight);
  if (!lit) return null;
  return serializeLogFilters(choice) === serializeLogFilters(choiceForWindow(lit, tonight)) ? lit : null;
}

/** The window a chart opens on: 25/26 when he has no games this season and some then. */
export function openingWindow(current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[] = []): PropWindow {
  void older;
  return current.length === 0 && prior.length > 0 ? "prior" : "l10";
}

/**
 * The sample a chart opens on. Last 10 of 25/26 when he has no games this
 * season and some then; last 10 of 24/25 when that is the only log he has.
 */
export function openingChoice(current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[], tonight: string): LogFilterChoice {
  if (current.length === 0 && prior.length > 0) return choiceForWindow("prior", tonight);
  if (current.length === 0 && older.length > 0) return { scope: [OLDER_SEASON], count: 10, chips: [], rankWindow: "all" };
  return choiceForWindow("l10", tonight);
}

/** The window the address names, or the one this player's chart opens on. */
export function chartWindow(asked: PropWindow | null | undefined, current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[] = []): PropWindow {
  return asked ?? openingWindow(current, prior, older);
}

/** What the address keeps for a chosen window. The one the chart opens on stays out. */
export function windowParam(chosen: PropWindow | null, opening: PropWindow): PropWindow | null {
  return chosen === opening ? null : chosen;
}

/**
 * What the chart uses. A filter string with `n:` wins, and an old `n:all` is 20.
 * Filters with no count keep Season, 25/26 or H2H as a full season, plus those
 * seasons and chips. Anything else is the last 10, or the window when Filters is empty.
 */
export function effectiveChoice(window: PropWindow, filters: string | null | undefined, tonight: string): LogFilterChoice {
  if (!filters) return choiceForWindow(window, tonight);
  const parsed = parseLogFilters(filters);
  const tokens = tokensOf(filters);
  if (hasCountToken(tokens) || !fullSeasonWindow(window)) return parsed;
  const base = choiceForWindow(window, tonight);
  return {
    scope: namesSeasons(filters, tokens) ? parsed.scope : base.scope,
    count: base.count,
    chips: [...new Set([...parsed.chips, ...base.chips])],
    rankWindow: parsed.rankWindow,
  };
}

/**
 * The address for a chart choice. Season, 25/26 and H2H keep `window=` and put
 * only seasons and chips in `filters`, so a chip does not collapse a full season.
 */
export function chartAddress(choice: LogFilterChoice, tonight: string, opening: PropWindow): { window: PropWindow | null; filters: string | null } {
  const lit = litWindow(choice, tonight);
  const preset = exactWindow(choice, tonight);
  if (!preset && lit && fullSeasonWindow(lit)) {
    return { window: windowParam(lit, opening), filters: serializeLogFilters(choice) };
  }
  return { window: windowParam(preset, opening), filters: preset ? null : serializeLogFilters(choice) };
}

/**
 * The sample a window chip opens. Filters the player turned on come along.
 * Head to head's opponent stays with head to head, so last 10 and the season
 * are not narrowed to tonight's opponent. L5, L10 and Season keep the seasons
 * already on.
 */
export function previewChoice(window: PropWindow, choice: LogFilterChoice, tonight: string): LogFilterChoice {
  const base = choiceForWindow(window, tonight);
  const lit = litWindow(choice, tonight);
  const owned = new Set(lit ? choiceForWindow(lit, tonight).chips : []);
  const tonightChip = tonight ? `opp:${tonight}` : null;
  const extras = choice.chips.filter((chip) => {
    if (owned.has(chip)) return false;
    if (window === "h2h") return opponentOf(chip) === null;
    return chip !== tonightChip;
  });
  const chips = [...new Set([...extras, ...base.chips])];
  const scope = window === "l5" || window === "l10" || window === "season" ? choice.scope : base.scope;
  return { scope, count: base.count, chips, rankWindow: rankWindowOf(choice) };
}

/** Both sides need this many games before the swing is a real difference. */
const MIN_SWING_GAMES = 2;

/**
 * His average without the teammate, minus his average with him.
 * Null until both sides have two games.
 */
export function teammateSwing<T extends LogGame & BoxScoreStats>(games: readonly T[], stat: StatId, teammateId: string): number | null {
  const split = teammateAverages(games, stat, teammateId);
  if (split.withoutGames < MIN_SWING_GAMES || split.withGames < MIN_SWING_GAMES || split.without === null || split.with === null) return null;
  return split.without - split.with;
}

export interface TeammateAverages {
  with: number | null;
  withGames: number;
  without: number | null;
  withoutGames: number;
}

/** His averages with and without the teammate. Games outside tenure sit on neither side. */
export function teammateAverages<T extends LogGame & BoxScoreStats>(games: readonly T[], stat: StatId, teammateId: string): TeammateAverages {
  const without: number[] = [];
  const together: number[] = [];
  for (const game of games) {
    const value = getStatValue(game, stat);
    if (value === null) continue;
    if (teammateSat(game, teammateId)) without.push(value);
    else if (teammatePlayed(game, teammateId)) together.push(value);
  }
  return { with: average(together), withGames: together.length, without: average(without), withoutGames: without.length };
}

/** The rate to print. Null below five decided games, and null when nothing was decided. */
export function filteredRate<T extends BoxScoreStats>(games: readonly T[], stat: StatId, line: number): number | null {
  const hit = computeHitRate(statValues(games, stat), line);
  return hit.total >= MIN_STAND_OUT_SAMPLE && hit.rate !== null ? hit.rate : null;
}
