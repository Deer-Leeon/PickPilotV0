"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { StatId, UpcomingGameContext } from "@/data/types";
import type { TrendMetric } from "@/lib/research/chart";
import type { SampleWindow } from "@/lib/research/sample";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { ChartModel } from "@/lib/research/view";
import { ChartControls } from "./ChartControls";
import { ChartLegend } from "./ChartLegend";
import { HitRatePlot } from "./HitRatePlot";

interface HitRateChartProps {
  stat: StatId;
  /** The prop line the bars are measured against. */
  line: number;
  chart: ChartModel;
  /** One sentence on the games on screen: "7 of 10 games over 13.5 points · last 10 · average 15.7". */
  headline: string | null;
  upcoming: UpcomingGameContext;
  sample: SampleWindow;
  onSampleChange: (sample: SampleWindow) => void;
  /** The trend line added to the chart, or null for none. */
  trend: TrendMetric | null;
  onTrendChange: (trend: TrendMetric | null) => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  /** The active-filter chips, rendered between the controls and the chart. */
  filterBar?: ReactNode;
}

/**
 * The page's main chart, under a one-sentence record of the games on screen:
 * one bar per game for the selected stat, green when it beat the line and red
 * when it did not, with tonight's game as a dashed placeholder. One trend line
 * can be added (opponent defense rank, minutes, shot attempts) on the
 * right-hand axis; none is on at first.
 */
export function HitRateChart({
  stat,
  line,
  chart,
  headline,
  upcoming,
  sample,
  onSampleChange,
  trend,
  onTrendChange,
  hasFilters,
  onClearFilters,
  filterBar,
}: HitRateChartProps) {
  return (
    <Card className="@container p-4 shadow-lg sm:p-5" {...flashKey(standOutTargets.chart)}>
      {headline ? <h2 className="pb-3 text-name font-semibold text-fg tabular-nums">{headline}</h2> : null}
      <ChartControls
        sample={sample}
        onSampleChange={onSampleChange}
        trend={trend}
        onTrendChange={onTrendChange}
        className={hasFilters ? "pb-2.5" : "pb-4"}
      />

      {filterBar}

      {chart.bars.length === 0 ? (
        <EmptyState
          className="h-64"
          title="No games match"
          description={
            hasFilters
              ? "No game in this sample passes every active filter. Widen a rank window, remove a filter or use a longer sample."
              : "There are no completed games in this sample yet."
          }
          action={
            hasFilters ? (
              <Button size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <HitRatePlot stat={stat} line={line} chart={chart} upcoming={upcoming} />
      )}

      <ChartLegend line={line} trendLabel={chart.trend?.scale.label ?? null} />
    </Card>
  );
}
