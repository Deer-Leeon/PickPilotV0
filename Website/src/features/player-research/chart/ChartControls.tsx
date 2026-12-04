"use client";

import { OptionalChoice } from "@/components/ui/OptionalChoice";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import { TREND_LABELS, TREND_METRICS, type TrendMetric } from "@/lib/research/chart";
import { SAMPLE_WINDOWS, sampleOptions, type SampleWindow } from "@/lib/research/sample";

interface ChartControlsProps {
  sample: SampleWindow;
  onSampleChange: (sample: SampleWindow) => void;
  trend: TrendMetric | null;
  onTrendChange: (trend: TrendMetric | null) => void;
  className?: string;
}

const SAMPLE_OPTIONS = sampleOptions(SAMPLE_WINDOWS);
const TREND_OPTIONS = TREND_METRICS.map((value) => ({ value, label: TREND_LABELS[value] }));

const controlLabel = "shrink-0 text-caption font-medium text-fg-subtle";

/** The chart's sample window, and the one trend line that can be added to it. */
export function ChartControls({ sample, onSampleChange, trend, onTrendChange, className }: ChartControlsProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <div className="flex items-center gap-2">
        <span className={controlLabel}>
          <Term {...explain("SAMPLE")}>Sample</Term>
        </span>
        <SegmentedControl label="Sample window" value={sample} onChange={onSampleChange} options={SAMPLE_OPTIONS} />
      </div>
      <OptionalChoice
        label="Add to chart"
        lead={
          <span className={controlLabel}>
            <Term {...explain("TREND")}>Add to chart</Term>
          </span>
        }
        options={TREND_OPTIONS}
        value={trend}
        onChange={onTrendChange}
      />
    </div>
  );
}
