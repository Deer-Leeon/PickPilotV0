"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { StatWindow } from "@/data/types";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { sampleOptions } from "@/lib/research/sample";

interface WindowControlProps {
  value: StatWindow;
  onChange: (value: StatWindow) => void;
}

const OPTIONS = sampleOptions(STAT_WINDOWS);

/** Last 3 games, last 5 games or the whole season. */
export function WindowControl({ value, onChange }: WindowControlProps) {
  return <SegmentedControl label="Sample window" value={value} onChange={onChange} options={OPTIONS} />;
}
