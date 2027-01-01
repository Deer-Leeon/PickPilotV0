import type { StatId } from "@/data/types";
import { isYesNo, statValues, type BoxScoreStats } from "./stats";

export const MIN_CUSTOM_LINE = 0.5;
const MAX_CUSTOM_LINE = 199.5;
const SAMPLE = 10;

/** The half point nearest an average. */
export function nearestHalf(average: number): number {
  return Math.min(MAX_CUSTOM_LINE, Math.max(MIN_CUSTOM_LINE, Math.floor(average) + 0.5));
}

/** Where a custom line starts: near the last-10 average, then 25/26, then 24/25. Null without a game. */
export function defaultCustomLine(current: readonly BoxScoreStats[], prior: readonly BoxScoreStats[], stat: StatId, older: readonly BoxScoreStats[] = []): number | null {
  const now = statValues(current, stat);
  const last = statValues(prior, stat);
  const values = (now.length > 0 ? now : last.length > 0 ? last : statValues(older, stat)).slice(-SAMPLE);
  if (values.length === 0) return null;
  if (isYesNo(stat)) return MIN_CUSTOM_LINE;
  return nearestHalf(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/** The line in the address, when it is one the stepper can reach. */
export function readCustomLine(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,3}\.5$/.test(value)) return null;
  const line = Number(value);
  return line >= MIN_CUSTOM_LINE && line <= MAX_CUSTOM_LINE ? line : null;
}

export function stepCustomLine(line: number, by: 1 | -1): number {
  return Math.min(MAX_CUSTOM_LINE, Math.max(MIN_CUSTOM_LINE, line + by));
}

export function canStep(line: number, by: 1 | -1): boolean {
  return stepCustomLine(line, by) !== line;
}

/** The address value for a line. The starting line stays out. */
export function writeCustomLine(line: number, start: number): string | null {
  return line === start ? null : String(line);
}
