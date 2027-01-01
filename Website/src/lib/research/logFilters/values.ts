import { FILTER_RANK_KEYS, rankAt, type FilterRankKey, type RankWindow } from "../oppFilterRanks";
import { PLAY_TYPE_KEYS, type PlayTypeKey } from "../playTypeRanks";
import type { ChipRange } from "./choice";
import { RANK_SCALE, RANGE_DEFS, gameMargin, isRankChip, rangeStep, type LogGame } from "./definitions";

/** The opponent ranks a played game and tonight's game both carry. */
export type RankedGame = Pick<LogGame, "oppRanks" | "ranks" | "playRanks" | "rankWindows" | "def">;

export interface RangeScale {
  lo: number;
  hi: number;
  step: number;
}

const PACKED: Readonly<Record<string, FilterRankKey>> = { defRtg: "defRtg", pullUp: "pullUp", pace: "pace", fg3aAllow: "fg3a", ftaAllow: "fta", atb3: "atb3", mid: "mid", paint: "paint", ra: "ra" };
const PLAY_KEYS: ReadonlySet<string> = new Set(PLAY_TYPE_KEYS);

/** The opponent's rank a ranking chip reads. Null when it has none. */
export function chipRank(game: RankedGame, id: string): number | null {
  if (id === "dvp") return game.oppRanks.dvp;
  if (PLAY_KEYS.has(id)) return rankAt(PLAY_TYPE_KEYS, game.playRanks, id as PlayTypeKey);
  const key = PACKED[id];
  return key ? rankAt(FILTER_RANK_KEYS, game.ranks, key) : null;
}

/** Tonight's opponent on every ranking chip, for one ranking window. */
export function tonightRanks(game: RankedGame, window: RankWindow): Record<string, number | null> {
  const ranked = withRankWindow(game, window);
  return Object.fromEntries(RANGE_DEFS.filter((def) => def.range === "rank").map((def) => [def.id, chipRank(ranked, def.id)]));
}

const STAT_VALUES: Readonly<Record<string, (game: LogGame) => number | null | undefined>> = {
  min: (game) => game.min,
  pts: (game) => game.pts,
  ast: (game) => game.ast,
  reb: (game) => game.reb,
  usg: (game) => game.usg,
  fg: (game) => (game.fga > 0 && game.fgm !== undefined ? (game.fgm / game.fga) * 100 : null),
  fga: (game) => game.fga,
  fg3a: (game) => game.fg3a,
  fg3m: (game) => game.fg3m,
  fta: (game) => game.fta,
  pf: (game) => game.pf,
  drives: (game) => game.drives,
  poss: (game) => game.timeOfPoss,
  margin: gameMargin,
  total: (game) => (typeof game.teamScore === "number" && typeof game.oppScore === "number" ? game.teamScore + game.oppScore : null),
};

/** The figure a range chip reads. Null when that game cannot answer it. */
export function chipValue(game: LogGame, id: string): number | null {
  return isRankChip(id) ? chipRank(game, id) : (STAT_VALUES[id]?.(game) ?? null);
}

/** The ranks the chosen window packed, written onto the fields the filters already read. Play types stay on the whole season. */
export function withRankWindow<T extends RankedGame>(game: T, window: RankWindow): T {
  if (window === "all") return game;
  const pack = game.rankWindows?.[window];
  return { ...game, oppRanks: { ...game.oppRanks, dvp: pack?.dvp ?? null }, ranks: pack?.ranks, def: pack?.def };
}

/** Full span of values in these games. Null when no game can answer the chip. */
export function spanOf(games: readonly LogGame[], id: string): { lo: number; hi: number } | null {
  let span: { lo: number; hi: number } | null = null;
  for (const game of games) {
    const value = chipValue(game, id);
    if (value === null) continue;
    span = span ? { lo: Math.min(span.lo, value), hi: Math.max(span.hi, value) } : { lo: value, hi: value };
  }
  return span;
}

/** The slider's ends. Rankings run from #1 to #30. Stats use the sample, out to the next whole step. */
export function rangeScale(games: readonly LogGame[], id: string): RangeScale | null {
  if (isRankChip(id)) return { ...RANK_SCALE, step: 1 };
  const span = spanOf(games, id);
  if (!span) return null;
  const step = rangeStep(id);
  const places = step < 1 ? 1 : 0;
  const toStep = (value: number, round: (steps: number) => number) => Number((round(Number((value / step).toFixed(6))) * step).toFixed(places));
  return { lo: toStep(span.lo, Math.floor), hi: toStep(span.hi, Math.ceil), step };
}

/** The two handles. An open end sits on the scale. */
export function sliderEnds(range: ChipRange, scale: { lo: number; hi: number }): [number, number] {
  const lo = range.lo ?? scale.lo;
  const hi = range.hi ?? scale.hi;
  return lo <= hi ? [lo, hi] : [hi, lo];
}

/** The bounds to save. A stat handle resting on the end of its scale is open, so a season added later is not cut off by it. */
export function openEnds(id: string, lo: number, hi: number, scale: { lo: number; hi: number }): [number | null, number | null] {
  if (isRankChip(id)) return [lo, hi];
  return [lo <= scale.lo ? null : lo, hi >= scale.hi ? null : hi];
}

/** A typed bound, snapped to the step and kept on the scale. */
export function snapBound(value: number, scale: RangeScale): number {
  const steps = Math.round((value - scale.lo) / scale.step);
  const snapped = Number((scale.lo + steps * scale.step).toFixed(scale.step < 1 ? 1 : 0));
  return Math.min(scale.hi, Math.max(scale.lo, snapped));
}
