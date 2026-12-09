"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ToggleChip } from "@/components/ui/ToggleChip";
import type { LeaderWindow } from "@/lib/research/leaders";
import { LEADER_WINDOWS } from "@/lib/research/leaders";
import { sampleOptions } from "@/lib/research/sample";
import { STUDIO_MARKETS, STUDIO_MARKET_LABELS, type StudioMarket } from "@/lib/research/studio/studioLeaders";
import { StudioSearchField } from "../shared/StudioSearchField";

const WINDOWS = sampleOptions(LEADER_WINDOWS);

const MARKETS = STUDIO_MARKETS.map((value) => ({ value, label: STUDIO_MARKET_LABELS[value] }));

/** The sample window, the market, Grade A only and the name search. */
export function LeadersControls({
  window,
  market,
  gradeA,
  query,
  onWindow,
  onMarket,
  onGradeA,
  onQuery,
}: {
  window: LeaderWindow;
  market: StudioMarket;
  gradeA: boolean;
  query: string;
  onWindow: (window: LeaderWindow) => void;
  onMarket: (market: StudioMarket) => void;
  onGradeA: (on: boolean) => void;
  onQuery: (query: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 max-sm:gap-x-4 max-sm:gap-y-4">
      <SegmentedControl label="Sample window" options={WINDOWS} value={window} onChange={onWindow} font="sans" />
      <SegmentedControl label="Market" options={MARKETS} value={market} onChange={onMarket} font="sans" />
      <ToggleChip pressed={gradeA} onChange={onGradeA} className="max-sm:min-h-11">
        Grade A only
      </ToggleChip>
      <StudioSearchField value={query} onChange={onQuery} label="Search players" className="min-w-40 flex-1 sm:w-44 sm:flex-none" />
    </div>
  );
}
