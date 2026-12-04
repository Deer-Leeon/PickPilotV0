"use client";

import { ButtonTabs } from "@/components/ui/Tabs";
import type { PlayerResearch, StatId } from "@/data/types";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { availableStats, type ResearchView } from "@/lib/research/view";
import { PlayerHeader } from "./PlayerHeader";
import { HEADER_BAND, HEADER_WIDTH } from "./playerLayout";
import { StatStrip } from "./StatStrip";

interface PlayerHeaderBandProps {
  league: string;
  research: PlayerResearch;
  view: ResearchView;
  filterCount: number;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  onOpenRoster: () => void;
  onStatChange: (stat: StatId) => void;
}

/** The pinned band at the top of the page: who and what is being researched, the figures for the games on screen, and the market tabs. */
export function PlayerHeaderBand({ league, research, view, filterCount, filtersOpen, onToggleFilters, onOpenRoster, onStatChange }: PlayerHeaderBandProps) {
  return (
    <div className={HEADER_BAND}>
      <div className={HEADER_WIDTH}>
        <PlayerHeader
          league={league}
          research={research}
          prop={view.prop}
          filterCount={filterCount}
          filtersOpen={filtersOpen}
          onToggleFilters={onToggleFilters}
          onOpenRoster={onOpenRoster}
        />
        <div className="pb-3">
          <StatStrip hitRate={view.hitRate} stats={view.strip} />
        </div>
        <ButtonTabs
          label="Stat"
          value={view.stat}
          onChange={onStatChange}
          tabs={availableStats(research.props).map((id) => ({ value: id, label: STAT_FAMILIES[id].label }))}
        />
      </div>
    </div>
  );
}
