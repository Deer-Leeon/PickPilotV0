"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import type { StatWindow } from "@/data/types";
import { explain } from "@/lib/glossary";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { sampleOptions } from "@/lib/research/sample";

interface WindowControlProps {
  value: StatWindow;
  onChange: (value: StatWindow) => void;
}

const OPTIONS = sampleOptions(STAT_WINDOWS);

/** Last 3 games, last 5 games or the whole season, under a "Sample" label that explains itself. */
export function WindowControl({ value, onChange }: WindowControlProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-caption font-medium text-fg-subtle">
        <Term {...explain("SAMPLE")}>Sample</Term>
      </span>
      <SegmentedControl label="Sample window" value={value} onChange={onChange} options={OPTIONS} />
    </div>
  );
}
