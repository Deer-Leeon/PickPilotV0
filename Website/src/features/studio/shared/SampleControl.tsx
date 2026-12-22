"use client";

import { SideScroller } from "@/components/ui/SideScroller";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { MatchupSample } from "@/data/types";
import { MATCHUP_SAMPLES, matchupSampleOptions } from "@/lib/research/matchupSamples";

/** H2H, L5, L10, L20 and the two seasons, for one section that follows a matchup sample. */
export function SampleControl({
  label,
  value,
  onChange,
  seasonLabel,
  scope,
  samples = MATCHUP_SAMPLES,
}: {
  /** Accessible name, so each section's switch is its own. */
  label: string;
  value: MatchupSample;
  onChange: (value: MatchupSample) => void;
  /** This season, as the league writes it, such as '26-'27. */
  seasonLabel: string;
  /** The sample blocks this switch reveals. */
  scope?: string;
  /** The samples this switch offers. The full matchup list when omitted. */
  samples?: readonly MatchupSample[];
}) {
  const offered = new Set(samples);
  return (
    <SideScroller className="min-w-0">
      <SegmentedControl
        label={label}
        options={matchupSampleOptions(seasonLabel).filter((option) => offered.has(option.value))}
        value={value}
        onChange={onChange}
        font="sans"
        scope={scope}
      />
    </SideScroller>
  );
}
