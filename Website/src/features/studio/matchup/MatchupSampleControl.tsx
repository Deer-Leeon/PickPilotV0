"use client";

import { SideScroller } from "@/components/ui/SideScroller";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { MatchupSample } from "@/data/types";
import { matchupSampleOptions } from "@/lib/research/matchupSamples";

/** H2H, L5, L10, L20 and the two seasons, for one matchup section. */
export function MatchupSampleControl({
  label,
  value,
  onChange,
  seasonLabel,
  scope,
}: {
  /** Accessible name, so each section's switch is its own. */
  label: string;
  value: MatchupSample;
  onChange: (value: MatchupSample) => void;
  /** This season, as the league writes it, such as '26-'27. */
  seasonLabel: string;
  /** The sample blocks this switch reveals. */
  scope?: string;
}) {
  return (
    <SideScroller className="min-w-0">
      <SegmentedControl label={label} options={matchupSampleOptions(seasonLabel)} value={value} onChange={onChange} font="sans" scope={scope} />
    </SideScroller>
  );
}
