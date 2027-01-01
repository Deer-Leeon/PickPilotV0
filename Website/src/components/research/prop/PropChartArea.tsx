"use client";

import type { RefObject } from "react";
import { LazySheet } from "@/components/ui/LazySheet";
import type { PlayerResearch } from "@/data/types";
import { cn } from "@/lib/cn";
import type { StudioTrend } from "@/lib/research/chart";
import type { ChartLine } from "@/lib/research/chartMarket";
import { DEFAULT_LOG_FILTER, isDefaultLogFilter, rankWindowOf, tonightRanks, type LogFilterChoice } from "@/lib/research/logFilters";
import { defenseGroup, defenseGroupLabel } from "@/lib/research/oppRanks";
import { filterTeammates } from "@/lib/research/teammates";
import { reflectChoice, reflectWindow } from "./drawerSync";
import { FilterDrawer } from "./FilterDrawer";
import { PropLogChart } from "./PropLogChart";

export interface ChartAreaProps {
  research: PlayerResearch;
  choice: LogFilterChoice;
  /** The chart's overlay. Null is none. */
  trend: StudioTrend | null;
  onChoice: (choice: LogFilterChoice) => void;
  onTrend: (trend: StudioTrend | null) => void;
  trends?: readonly StudioTrend[];
}

/** The chart and the filters beside it, which rise as a sheet on a phone. */
export function PropChartArea({
  research,
  prop,
  choice,
  trend,
  onChoice,
  onTrend,
  trends,
  inline,
  filtersToggle,
  filtersOpen,
  setFiltersOpen,
  closeFilters,
}: ChartAreaProps & {
  prop: ChartLine;
  inline: boolean;
  filtersToggle: RefObject<HTMLInputElement | null>;
  filtersOpen: boolean;
  setFiltersOpen: (update: boolean | ((open: boolean) => boolean)) => void;
  closeFilters: () => void;
}) {
  const { player, gameLog, upcoming, opponent } = research;
  const teammates = research.game.leagueId === "nba" ? filterTeammates(research) : [];
  const defense = defenseGroupLabel(defenseGroup(player.position));
  const ranks = tonightRanks(upcoming, rankWindowOf(choice));
  return (
    <>
      <div className="relative" data-prop-filters>
        <div data-prop-filter-grid className="min-w-0">
          <div className="min-w-0 overflow-hidden">
            <PropLogChart
              prop={prop}
              log={gameLog}
              priorLog={research.priorLog}
              olderLog={research.olderLog}
              missedLog={research.missedLog}
              opponentAbbr={opponent.abbr}
              upcoming={upcoming}
              position={research.player.matchupPosition}
              choice={choice}
              onChoice={onChoice}
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen((open) => !open)}
              pinFilters
              trend={trend}
              onTrend={onTrend}
              trends={trends}
            />
          </div>
          <div data-filter-drawer>
            <FilterDrawer
              current={gameLog}
              prior={research.priorLog}
              older={research.olderLog}
              choice={choice}
              tonight={opponent.abbr}
              teammates={teammates}
              stat={prop.stat}
              defense={defense}
              tonightRanks={ranks} playRanksAsOf={upcoming.playRanksAsOf}
              hideClear
              onChange={onChoice}
              className="h-full bg-inset"
            />
          </div>
        </div>
        <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 @md:right-5">
          <button
            type="button"
            data-clear-filters=""
            onClick={() => {
              reflectChoice(DEFAULT_LOG_FILTER);
              reflectWindow("l10");
              onChoice(DEFAULT_LOG_FILTER);
            }}
            className={cn(
              "rounded-md px-2 py-1 text-caption font-medium max-sm:hidden",
              isDefaultLogFilter(choice) ? "text-fg-subtle" : "bg-control text-fg-soft hover:bg-control-hover active:bg-control-hover",
            )}
          >
            Clear all
          </button>
          <label
            className={cn(
              "relative inline-flex cursor-pointer items-center justify-center rounded-md bg-control px-2 py-1 text-caption font-medium text-fg-soft",
              "hover:bg-control-hover active:bg-control-hover",
              "has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg",
              "max-sm:h-11 max-sm:min-w-11",
            )}
          >
            <input
              ref={filtersToggle}
              type="checkbox"
              data-filter-open=""
              aria-label="Filters"
              onChange={(event) => setFiltersOpen(event.target.checked)}
              className="absolute inset-0 cursor-pointer appearance-none"
            />
            <span className="pointer-events-none">Filters</span>
          </label>
        </div>
      </div>
      <LazySheet
        open={filtersOpen && !inline}
        onOpenChange={(open) => {
          if (!open) closeFilters();
        }}
        title="Filters"
        side="bottom"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          filtersToggle.current?.focus();
        }}
      >
        <FilterDrawer current={gameLog} prior={research.priorLog} older={research.olderLog} choice={choice} tonight={opponent.abbr} teammates={teammates} stat={prop.stat} defense={defense} tonightRanks={ranks} playRanksAsOf={upcoming.playRanksAsOf} onChange={onChoice} />
      </LazySheet>
    </>
  );
}
