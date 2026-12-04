import type { StatWindow } from "@/data/types";

export type SampleWindow = "l5" | "l10" | "season";

export const SAMPLE_WINDOWS: readonly SampleWindow[] = ["l5", "l10", "season"];

/** How many of the latest games each window takes. Null is the whole log. */
export const SAMPLE_WINDOW_SIZE: Record<SampleWindow, number | null> = { l5: 5, l10: 10, season: null };

/**
 * The most recent games for a sample window.
 * Expects the log oldest first and keeps that order.
 */
export function takeSample<T>(log: readonly T[], window: SampleWindow): T[] {
  const size = SAMPLE_WINDOW_SIZE[window];
  return size === null ? [...log] : log.slice(-size);
}

/** Every sample a page can offer, labelled the same in both designs. */
export type AnySampleWindow = SampleWindow | StatWindow;

export const SAMPLE_LABELS: Record<AnySampleWindow, string> = { l3: "L3", l5: "L5", l10: "L10", season: "Season" };

/** A sample switch's options, in the order given. */
export function sampleOptions<W extends AnySampleWindow>(windows: readonly W[]): { value: W; label: string }[] {
  return windows.map((value) => ({ value, label: SAMPLE_LABELS[value] }));
}

/** Mean of a list, or null for an empty list. Missing data is never zero. */
export function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
