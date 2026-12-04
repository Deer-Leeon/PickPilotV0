import type { MatchupPosition, OppRanks } from "@/data/types";
import { isSoftMatchup } from "./matchup";
import { average } from "./sample";

/**
 * Scales for the hit-rate bar chart and its trend-line overlay.
 * Everything returns fractions of the plot height (0 = baseline, 1 = top),
 * so the chart component only has to turn them into percentages.
 */

/** Rounds an axis up to a tidy maximum with some headroom above the data. */
export function niceAxisMax(maxValue: number, line: number): number {
  const target = Math.max(maxValue, line, 1) * 1.18;
  if (target <= 2) return 2;
  const step = target <= 12 ? 2 : target <= 24 ? 4 : target <= 70 ? 5 : 10;
  return Math.ceil(target / step) * step;
}

/** Bar height as a fraction of the plot. Zero still shows a sliver so the bar is visible. */
export function barFraction(value: number, axisMax: number): number {
  if (axisMax <= 0) return 0;
  return Math.min(1, Math.max(0.035, value / axisMax));
}

export function lineFraction(line: number, axisMax: number): number {
  if (axisMax <= 0) return 0;
  return Math.min(1, Math.max(0, line / axisMax));
}

// --- Trend-line overlay ----------------------------------------------------

/** The classic chart's optional trend lines. None is on at first: off is null. */
export const TREND_METRICS = ["oppDef", "pnr", "min", "fga"] as const;
export type TrendMetric = (typeof TREND_METRICS)[number];

/** What both designs call each number that can be added to the chart. */
export const TREND_LABELS: Record<TrendMetric | "usg", string> = {
  oppDef: "Opponent defense",
  pnr: "Pick-and-roll defense",
  min: "Minutes",
  fga: "Shot attempts",
  usg: "Usage",
};

export interface TrendPointSource {
  oppRanks: OppRanks;
  min: number;
  fga: number;
}

export function trendValue(game: TrendPointSource, metric: TrendMetric): number {
  switch (metric) {
    case "oppDef":
      return game.oppRanks.dvp;
    case "pnr":
      return game.oppRanks.pnr;
    case "min":
      return game.min;
    case "fga":
      return game.fga;
  }
}

export interface TrendScale {
  metric: TrendMetric;
  /** Legend text, e.g. "Opponent defense vs PF". */
  label: string;
  isRank: boolean;
  min: number;
  max: number;
  /** Right-hand axis labels, top to bottom. */
  axis: [string, string, string];
  format: (value: number) => string;
  /** Emerald when true, red when false. */
  isFavorable: (value: number) => boolean;
}

/**
 * Builds the right-hand scale for a trend metric.
 * Ranks always span 1-30 with the softest defense at the top. Minutes and shot
 * attempts span the sample's own range and are favourable at or above the
 * season average.
 */
export function buildTrendScale(
  metric: TrendMetric,
  values: readonly number[],
  seasonAverage: number,
  position: MatchupPosition,
): TrendScale {
  if (metric === "oppDef" || metric === "pnr") {
    return {
      metric,
      label: metric === "oppDef" ? `${TREND_LABELS.oppDef} vs ${position}` : TREND_LABELS.pnr,
      isRank: true,
      min: 1,
      max: 30,
      axis: ["#30 Soft", "#15 Avg", "#1 Tough"],
      format: (value) => `#${value}`,
      isFavorable: isSoftMatchup,
    };
  }
  const unit = metric === "min" ? "MIN" : "FGA";
  const { min, max } = numericRange(values, seasonAverage);
  return {
    metric,
    label: metric === "min" ? "Minutes played" : TREND_LABELS.fga,
    isRank: false,
    min,
    max,
    axis: [`${max} ${unit}`, `${Math.round((min + max) / 2)} ${unit}`, `${min} ${unit}`],
    format: (value) => (metric === "min" ? `${value}m` : `${value}`),
    isFavorable: (value) => value >= seasonAverage,
  };
}

/** Same headroom the minutes and attempts scales use. Shared so usage does not grow a second formula. */
function numericRange(values: readonly number[], seasonAverage: number): { min: number; max: number } {
  const lo = Math.floor((Math.min(...values, seasonAverage) - 3) / 2) * 2;
  const hi = Math.ceil((Math.max(...values, seasonAverage) + 3) / 2) * 2;
  const min = Math.max(0, lo);
  const max = Math.max(min + 4, hi);
  return { min, max };
}

/** Position of a trend point as a fraction of the plot height, kept off the edges. */
export function trendFraction(value: number, scale: Pick<TrendScale, "min" | "max">): number {
  const span = scale.max - scale.min;
  if (span <= 0) return 0.5;
  return Math.min(0.9, Math.max(0.1, (value - scale.min) / span));
}

// --- Studio overlay --------------------------------------------------------
// Usage is a studio pill only. It stays off TREND_METRICS so the classic chart
// does not grow a new control.

/** The optional overlays. None is on at first: off is null. */
export const STUDIO_TRENDS = ["oppDef", "min", "fga", "usg"] as const;
export type StudioTrend = (typeof STUDIO_TRENDS)[number];

export interface StudioTrendGame {
  oppRanks: OppRanks;
  min: number;
  fga: number;
  usg: number;
}

export interface StudioTrendUpcoming {
  oppRanks: OppRanks;
  projectedMin: number;
  projectedFga: number;
}

export interface StudioTrendPoint {
  fraction: number;
  text: string;
  favorable: boolean;
}

export interface StudioTrendModel {
  isRank: boolean;
  points: StudioTrendPoint[];
  /** Tonight's value, when the feed has one. Usage has none. */
  tonight: (StudioTrendPoint & { caption: string }) | null;
}

/** Trend points for the studio log. An empty sample is left out. */
export function studioTrend(
  metric: StudioTrend,
  games: readonly StudioTrendGame[],
  season: readonly StudioTrendGame[],
  upcoming: StudioTrendUpcoming,
  position: MatchupPosition,
): StudioTrendModel | null {
  if (games.length === 0) return null;
  if (metric === "usg") return usageTrend(games, season);
  const trendValues = games.map((game) => trendValue(game, metric));
  const seasonAverage = average(season.map((game) => trendValue(game, metric))) ?? 0;
  const scale = buildTrendScale(metric, trendValues, seasonAverage, position);
  const tonightValue = metric === "min" ? upcoming.projectedMin : metric === "fga" ? upcoming.projectedFga : upcoming.oppRanks.dvp;
  const toPoint = (value: number): StudioTrendPoint => ({
    fraction: trendFraction(value, scale),
    text: scale.format(value),
    favorable: scale.isFavorable(value),
  });
  const tonight = toPoint(tonightValue);
  const caption = metric === "oppDef" ? `${tonight.text} ${isSoftMatchup(tonightValue) ? "Soft" : "Tough"}` : tonight.text;
  return { isRank: scale.isRank, points: trendValues.map(toPoint), tonight: { ...tonight, caption } };
}

function usageTrend(games: readonly StudioTrendGame[], season: readonly StudioTrendGame[]): StudioTrendModel {
  const values = games.map((game) => game.usg);
  const seasonAverage = average(season.map((game) => game.usg)) ?? 0;
  const scale = numericRange(values, seasonAverage);
  const text = (value: number) => `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
  return {
    isRank: false,
    points: values.map((value) => ({
      fraction: trendFraction(value, scale),
      text: text(value),
      favorable: value >= seasonAverage,
    })),
    tonight: null,
  };
}
