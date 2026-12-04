"use client";

import { OptionalChoice } from "@/components/ui/OptionalChoice";
import { Term } from "@/components/ui/Term";
import { explain } from "@/lib/glossary";
import { STUDIO_TRENDS, TREND_LABELS, type StudioTrend } from "@/lib/research/chart";

const OPTIONS = STUDIO_TRENDS.map((value) => ({ value, label: TREND_LABELS[value] }));

/** The chart's optional overlays, one at a time. Pressing the lit one turns it off. One sideways row on a narrow card, wrapping on a wider one. */
export function ChartOverlays({ trend, onChange }: { trend: StudioTrend | null; onChange: (trend: StudioTrend | null) => void }) {
  return (
    <OptionalChoice
      label="Add to chart"
      lead={
        <span className="shrink-0 text-caption font-medium text-fg-subtle">
          <Term {...explain("TREND")}>Add to chart</Term>
        </span>
      }
      options={OPTIONS}
      value={trend}
      onChange={onChange}
    />
  );
}
