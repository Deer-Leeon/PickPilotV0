import type { StatId } from "@/data/types";
import { computeHitRate, isHit } from "@/lib/research/hitRate";
import { EXTRA_PARTS, getStatValue, isCoreStat, isYesNo, type BoxScoreStats } from "@/lib/research/stats";
import type { BoardBar, BoardRow, BoardView } from "./playerBoard";

/** The samples the Players board offers, shortest first. */
export const BOARD_SAMPLES = ["l5", "l10", "l15", "l20", "season"] as const;
export type BoardSample = (typeof BOARD_SAMPLES)[number];

/** How many of the newest games each sample takes. Null is the whole season. */
export const BOARD_SAMPLE_GAMES: Record<BoardSample, number | null> = { l5: 5, l10: 10, l15: 15, l20: 20, season: null };

export const BOARD_SAMPLE_LABELS: Record<BoardSample, string> = { l5: "L5", l10: "L10", l15: "L15", l20: "L20", season: "Season" };

/** "Last 5", "Season": the bars' heading and the menu's rows. */
export const BOARD_SAMPLE_NAMES: Record<BoardSample, string> = { l5: "Last 5", l10: "Last 10", l15: "Last 15", l20: "Last 20", season: "Season" };

/** The most bars a row draws. The hit rate still counts the whole sample. */
export const BOARD_MAX_BARS = 20;

/** What the stored bars can answer when a row has no log. */
const STORED_SAMPLES: readonly BoardSample[] = ["l5", "l10"];
const STORED: BoardSample = "l10";

export function isBoardSample(value: string | null | undefined): value is BoardSample {
  return (BOARD_SAMPLES as readonly string[]).includes(value ?? "");
}

/** Eight bits a stat holds any box score. */
const SPAN = 256;

function part(value: number): number {
  return Math.min(SPAN - 1, Math.max(0, Math.round(value)));
}

/** One number a game: points, rebounds, assists and threes. */
export function packBoardLog(log: readonly BoxScoreStats[]): number[] {
  return log.map((game) => ((part(game.pts) * SPAN + part(game.reb)) * SPAN + part(game.ast)) * SPAN + part(game.threes));
}

export function unpackBoardGame(packed: number): BoxScoreStats {
  const rest = Math.floor(packed / SPAN);
  const high = Math.floor(rest / SPAN);
  return { pts: Math.floor(high / SPAN), reb: high % SPAN, ast: rest % SPAN, threes: packed % SPAN };
}

// One character for each extra part. "~" is missing.
const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const MISSING = "~";

/** The counts beyond the first four, one character each, for the same games as `packBoardLog`. */
export function packExtraLog(log: readonly BoxScoreStats[]): string {
  let packed = "";
  for (const game of log) {
    for (const key of EXTRA_PARTS) {
      const value = game[key];
      packed += typeof value === "number" ? DIGITS[Math.min(DIGITS.length - 1, Math.max(0, Math.round(value)))] : MISSING;
    }
  }
  return packed;
}

export function unpackExtraGame(game: BoxScoreStats, extra: string, index: number): BoxScoreStats {
  const width = EXTRA_PARTS.length;
  EXTRA_PARTS.forEach((key, at) => {
    const value = DIGITS.indexOf(extra[index * width + at] ?? MISSING);
    if (value >= 0) game[key] = value;
  });
  return game;
}

/** Whether a log holds any count beyond the first four. */
export function hasExtraStats(log: readonly BoxScoreStats[]): boolean {
  return log.some((game) => EXTRA_PARTS.some((key) => typeof game[key] === "number"));
}

/** The newest `count` values of a stat. A game without one is passed over. */
export function boardValues(log: readonly number[], extra: string | undefined, stat: StatId, count: number | null): number[] {
  const core = isCoreStat(stat);
  const values: number[] = [];
  for (let index = log.length - 1; index >= 0 && (count === null || values.length < count); index -= 1) {
    const game = unpackBoardGame(log[index]!);
    const value = getStatValue(core || extra === undefined ? game : unpackExtraGame(game, extra, index), stat);
    if (value !== null) values.push(value);
  }
  return values.reverse();
}

type Figures = Pick<BoardView, "hits" | "total" | "rate" | "bars">;

function share(value: number, peak: number): number {
  return peak > 0 && value > 0 ? Math.round((value / peak) * 100) / 100 : 0;
}

/** The hit rate over every value, and bars for the newest of them. */
export function boardFigures(values: readonly number[], line: number | null, stat?: StatId): Figures {
  const result = line === null ? null : computeHitRate(values, line);
  const drawn = values.slice(-BOARD_MAX_BARS);
  const peak = drawn.reduce((max, value) => Math.max(max, value), stat && isYesNo(stat) ? 1 : 0);
  return {
    hits: result && result.total > 0 ? result.hits : null,
    total: result && result.total > 0 ? result.total : null,
    rate: result?.rate ?? null,
    bars: drawn.map((value): BoardBar => [share(value, peak), line === null ? null : isHit(value, line) ? 1 : 0]),
  };
}

/** The samples these rows can fill. Rows from an older publisher hold only their last 10. */
export function boardSamples(rows: readonly Pick<BoardRow, "log">[]): readonly BoardSample[] {
  return rows.some((row) => row.log !== undefined) ? BOARD_SAMPLES : STORED_SAMPLES;
}

/** The sample asked for, or the last 10 when these rows cannot fill it. */
export function boardSampleFor(value: string | null | undefined, offered: readonly BoardSample[]): BoardSample {
  return isBoardSample(value) && offered.includes(value) ? value : STORED;
}

/** A shorter sample read off the stored bars. A push hides among them, so a view that holds one has no rate. */
function storedFigures(view: BoardView, count: number): Figures {
  if (view.bars.length <= count) return view;
  const kept = view.bars.slice(-count);
  const peak = kept.reduce((max, [value]) => Math.max(max, value), 0);
  const bars = kept.map(([value, hit]): BoardBar => [share(value, peak), hit]);
  if (view.line === null || view.total !== view.bars.length) return { hits: null, total: null, rate: null, bars };
  const hits = kept.filter(([, hit]) => hit === 1).length;
  return { hits, total: kept.length, rate: hits / kept.length, bars };
}

/** One prop's view over a sample. */
export function sampleView(view: BoardView, log: readonly number[] | undefined, stat: StatId, sample: BoardSample, extra?: string): BoardView {
  if (sample === STORED) return view;
  const count = BOARD_SAMPLE_GAMES[sample];
  if (!log) return count !== null && STORED_SAMPLES.includes(sample) ? { ...view, ...storedFigures(view, count) } : view;
  return { ...view, ...boardFigures(boardValues(log, extra, stat, count), view.line, stat) };
}
