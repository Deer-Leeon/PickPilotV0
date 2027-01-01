import { RANK_SCALE, isRankChip, rangeToken } from "../logFilters";

export interface Bounds {
  lo: number | null;
  hi: number | null;
  /** "Over" and "under" leave the number itself out. */
  strict?: boolean;
}

/** A phrase read in order, before each figure has found its filter. */
export type Part =
  | { kind: "filter"; id: string; bounds: Bounds | null }
  | { kind: "value"; bounds: Bounds; text: string; /** "30+" and "over 30" read as a stat line, not a rank. */ open: boolean; ranked: boolean }
  | { kind: "grade"; bounds: Bounds; pace: boolean; text: string }
  | { kind: "other" }
  | { kind: "break" };

type Filter = Extract<Part, { kind: "filter" }>;

/** Minutes, rates and time on the ball can hold a fraction. The rest are whole numbers. */
const DECIMAL = new Set(["min", "usg", "fg", "poss"]);

/** The saved token for a filter and the figures typed for it. */
export function boundToken(id: string, bounds: Bounds | null): string {
  if (!bounds) return rangeToken(id, null, null);
  const tenth = (value: number) => Number(value.toFixed(1));
  const { lo, hi, strict } = bounds;
  if (DECIMAL.has(id)) return rangeToken(id, lo === null ? null : tenth(strict ? lo + 0.1 : lo), hi === null ? null : tenth(strict ? hi - 0.1 : hi));
  return rangeToken(id, lo === null ? null : strict ? Math.floor(lo) + 1 : Math.ceil(lo), hi === null ? null : strict ? Math.ceil(hi) - 1 : Math.floor(hi));
}

const fitsRank = ({ lo, hi }: Bounds) => [lo, hi].every((value) => value === null || (Number.isInteger(value) && value >= RANK_SCALE.lo && value <= RANK_SCALE.hi));

/** The nearest filter in one direction, with no comma, "and" or other figure in between. */
function near(parts: readonly Part[], from: number, step: 1 | -1, fits: (filter: Filter) => boolean): Filter | null {
  for (let index = from + step; index >= 0 && index < parts.length; index += step) {
    const part = parts[index]!;
    if (part.kind === "break" || part.kind === "value" || part.kind === "grade") return null;
    if (part.kind === "filter") return fits(part) ? part : null;
  }
  return null;
}

/** True when the filter after this figure has a figure of its own behind it. */
function nextHasOwn(parts: readonly Part[], from: number): boolean {
  const at = parts.findIndex((part, index) => index > from && part.kind === "filter");
  const after = parts.slice(at + 1).find((part) => part.kind !== "other");
  return at >= 0 && after?.kind === "value";
}

/** Gives each figure to its filter. Returns the parts, and the words of any figure that found none. */
export function bindValues(parts: Part[]): { parts: Part[]; loose: string[] } {
  const loose: string[] = [];
  const free = (filter: Filter) => filter.bounds === null;
  const out = [...parts];
  parts.forEach((part, index) => {
    if (part.kind === "grade") {
      const graded = (filter: Filter) => free(filter) && isRankChip(filter.id) && (!part.pace || filter.id === "pace");
      const target = near(parts, index, 1, graded) ?? near(parts, index, -1, graded);
      if (target) target.bounds = part.bounds;
      else if (part.pace && !/^(high|low)/.test(part.text)) out[index] = { kind: "filter", id: "pace", bounds: part.bounds };
      else loose.push(part.text);
      return;
    }
    if (part.kind !== "value") return;
    const takes = (filter: Filter) => free(filter) && (!isRankChip(filter.id) || fitsRank(part.bounds)) && (!part.ranked || isRankChip(filter.id));
    const before = near(parts, index, -1, takes);
    const after = near(parts, index, 1, takes);
    const handOn = before !== null && after !== null && isRankChip(before.id) && !isRankChip(after.id) && (part.open || !nextHasOwn(parts, index));
    const target = handOn ? after : (before ?? after);
    if (target) {
      target.bounds = part.bounds;
      return;
    }
    const half = lastFilter(parts, index);
    if (half?.bounds && half.bounds.strict === part.bounds.strict && ((half.bounds.hi === null && part.bounds.lo === null) || (half.bounds.lo === null && part.bounds.hi === null))) {
      half.bounds = { ...half.bounds, lo: half.bounds.lo ?? part.bounds.lo, hi: half.bounds.hi ?? part.bounds.hi };
      return;
    }
    loose.push(part.text);
  });
  return { parts: out, loose };
}

/** The filter whose figure came just before this one, as in "min over 20 under 30". */
function lastFilter(parts: readonly Part[], from: number): Filter | null {
  for (let index = from - 1; index >= 0; index--) {
    const part = parts[index]!;
    if (part.kind === "filter") return part;
    if (part.kind === "break") return null;
  }
  return null;
}
