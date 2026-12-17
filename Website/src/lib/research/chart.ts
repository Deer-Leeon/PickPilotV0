import type { MatchupPosition, OppRanks } from "@/data/types";
import { isSoftMatchup } from "./matchup";
import { defenseGroup, defenseGroupLabel } from "./oppRanks";
import { average } from "./sample";

/**
 * Scales for the game log's trend-line overlay. Everything returns fractions
 * of the plot height (0 = baseline, 1 = top), so the chart component only has
 * to turn them into percentages.
 */

/** The trend lines read straight off a game: a rank, minutes or shot attempts. */
export const TREND_METRICS = ["oppDef", "min", "fga"] as const;
export type TrendMetric = (typeof TREND_METRICS)[number];

/** What each number that can be added to the chart is called. */
export const TREND_LABELS: Record<TrendMetric | "usg", string> = {
  oppDef: "Opponent defense",
  min: "Minutes",
  fga: "Shot attempts",
  usg: "Usage",
};

export interface TrendPointSource {
  oppRanks: OppRanks;
  min: number;
  fga: number;
}

export function trendValue(game: TrendPointSource, metric: TrendMetric): number | null {
  switch (metric) {
    case "oppDef":
      return game.oppRanks.dvp;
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
 * The rank always spans 1-30 with the softest defense at the top. Minutes and shot
 * attempts span the sample's own range and are favourable at or above the
 * season average.
 */
export function buildTrendScale(
  metric: TrendMetric,
  values: readonly number[],
  seasonAverage: number,
  position: MatchupPosition,
): TrendScale {
  if (metric === "oppDef") {
    return {
      metric,
      label: `${TREND_LABELS.oppDef} vs ${defenseGroupLabel(defenseGroup(position))}`,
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

// --- Overlay ---------------------------------------------------------------
// Usage has no rank or game field of its own to scale, so it is drawn on the
// sample's own range by usageTrend.

/** The optional overlays. None is on at first: off is null. */
export const STUDIO_TRENDS = ["oppDef", "min", "fga", "usg"] as const;
export type StudioTrend = (typeof STUDIO_TRENDS)[number];

export interface StudioTrendGame {
  oppRanks: OppRanks;
  min: number;
  fga: number;
  usg: number | null;
}

export interface StudioTrendUpcoming {
  oppRanks: OppRanks;
  projectedMin: number | null;
  projectedFga: number | null;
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
  if (trendValues.some((value) => value === null)) return null;
  const values = trendValues.filter((value): value is number => value !== null);
  const seasonValues = season.map((game) => trendValue(game, metric)).filter((value): value is number => value !== null);
  const seasonAverage = average(seasonValues) ?? 0;
  const scale = buildTrendScale(metric, values, seasonAverage, position);
  const tonightValue = metric === "min" ? upcoming.projectedMin : metric === "fga" ? upcoming.projectedFga : upcoming.oppRanks.dvp;
  const toPoint = (value: number): StudioTrendPoint => ({
    fraction: trendFraction(value, scale),
    text: scale.format(value),
    favorable: scale.isFavorable(value),
  });
  const points = values.map(toPoint);
  if (tonightValue === null) return { isRank: scale.isRank, points, tonight: null };
  const tonight = toPoint(tonightValue);
  const caption = metric === "oppDef" ? `${tonight.text} ${isSoftMatchup(tonightValue) ? "Soft" : "Tough"}` : tonight.text;
  return { isRank: scale.isRank, points, tonight: { ...tonight, caption } };
}

function usageTrend(games: readonly StudioTrendGame[], season: readonly StudioTrendGame[]): StudioTrendModel | null {
  const values = games.map((game) => game.usg).filter((value): value is number => value !== null);
  if (values.length === 0) return null;
  const seasonValues = season.map((game) => game.usg).filter((value): value is number => value !== null);
  const seasonAverage = average(seasonValues) ?? 0;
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
