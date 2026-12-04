"use client";

import { useEffect, useState } from "react";
import { useQueryStates } from "nuqs";
import { useRecentStore } from "@/components/shell/recentStore";
import { Sheet } from "@/components/ui/Sheet";
import type { PlayerResearch } from "@/data/types";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { useSheetSide } from "@/hooks/useSheetSide";
import { cn } from "@/lib/cn";
import { removeFilter } from "@/lib/research/filters";
import { buildResearchView, resolveStat } from "@/lib/research/view";
import { ActiveFilterBar } from "./ActiveFilterBar";
import { HitRateChart } from "./chart/HitRateChart";
import { FilterColumn } from "./FilterColumn";
import { FilterPanel, FilterPanelTitle } from "./FilterDrawer";
import { LowerModules } from "./LowerModules";
import { PlayerHeaderBand } from "./PlayerHeaderBand";
import { MODULES_AREA, MODULES_WIDTH } from "./playerLayout";
import { PLAYER_DEFAULTS, playerParsers, type PlayerPageState } from "./playerParams";
import { RosterList, RosterSidebar, rosterTitle } from "./RosterSidebar";
import { usePlayerFilters } from "./usePlayerFilters";
import { usePlayerReveal } from "./usePlayerReveal";

interface PlayerResearchPageProps {
  league: string;
  research: PlayerResearch;
}

interface ViewProps extends PlayerResearchPageProps {
  state: PlayerPageState;
  update: (patch: Partial<PlayerPageState>) => void;
}

function PlayerResearchView({ league, research, state, update }: ViewProps) {
  const { player, game, rosters, upcoming } = research;
  const { filters } = state;
  const filtersOpen = state.panel === "filters";

  // The navigation's Players link returns here for the rest of the night.
  const setLastPlayer = useRecentStore((state) => state.setLastPlayer);
  useEffect(() => {
    setLastPlayer({ id: player.id, gameId: game.id, date: game.date });
  }, [player.id, game.id, game.date, setLastPlayer]);

  // Whether the phone roster sheet is open. It does not belong in a shared link.
  const [rosterOpen, setRosterOpen] = useState(false);
  const isBelowLg = useMediaQuery(MEDIA.belowLg);
  const filterSide = useSheetSide("right");
  const rosterSide = useSheetSide("left");

  const { ctx, catalog, focusId, setFocusId, boundId, actions } = usePlayerFilters(research, filters, (next) => update({ filters: next }));
  const stat = resolveStat(research.props, state.stat);
  const view = buildResearchView(research, { stat, sample: state.sample, filters, trend: state.trend }, ctx);
  usePlayerReveal(state, update);

  const filterPanel = <FilterPanel catalog={catalog} filters={filters} focusId={focusId} {...actions} />;
  const filterTitle = <FilterPanelTitle total={catalog.length} activeCount={filters.length} onReset={actions.onReset} />;

  return (
    <div className="relative flex min-w-0 flex-1 overflow-hidden">
      {/*
        The left column holds the roster, or the filter drawer while it is open. Sharing one place keeps the
        chart's width, and leaves the right of the page to the side panel, so the stand-outs stay in view
        and change as filters are switched on.
      */}
      <RosterSidebar league={league} game={game} rosters={rosters} activePlayerId={player.id} className={cn("hidden", !filtersOpen && "lg:flex")} />
      {filtersOpen ? (
        <FilterColumn title={filterTitle} onDone={() => update({ panel: null })}>
          {filterPanel}
        </FilterColumn>
      ) : null}

      {/* On phones this whole column scrolls. From lg up the header stays put and only the modules scroll. */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
        <PlayerHeaderBand
          league={league}
          research={research}
          view={view}
          filterCount={filters.length}
          filtersOpen={filtersOpen}
          onToggleFilters={() => update({ panel: filtersOpen ? null : "filters" })}
          onOpenRoster={() => (isBelowLg ? setRosterOpen(true) : update({ panel: null }))}
          onStatChange={(next) => update({ stat: next })}
        />

        {/* Vertical padding sits on the inner wrapper, not on the scroll area: a pinned
            bar rests below its scroll area's padding, which would leave a gap above the module tabs. */}
        <div className={cn(MODULES_AREA, "lg:min-h-0 lg:flex-1 lg:overflow-y-auto")}>
          <div className={cn("space-y-5 py-4 sm:py-5", MODULES_WIDTH)}>
            <HitRateChart
              stat={stat}
              line={view.prop?.line ?? 0}
              chart={view.chart}
              headline={view.headline}
              upcoming={upcoming}
              sample={state.sample}
              onSampleChange={(sample) => update({ sample })}
              trend={state.trend}
              onTrendChange={(trend) => update({ trend })}
              hasFilters={filters.length > 0}
              onClearFilters={actions.onReset}
              filterBar={
                <ActiveFilterBar
                  filters={filters}
                  catalog={catalog}
                  focusId={filtersOpen ? boundId : null}
                  onSelect={(id) => {
                    setFocusId(id);
                    update({ panel: "filters" });
                  }}
                  onRemove={(id) => update({ filters: removeFilter(filters, id) })}
                  onClear={actions.onReset}
                />
              }
            />
            <LowerModules research={research} tab={state.tab} onTabChange={(tab) => update({ tab })} />
          </div>
        </div>
      </div>

      <Sheet
        open={filtersOpen && isBelowLg}
        onOpenChange={(open) => update({ panel: open ? "filters" : null })}
        title="Matchup filters"
        side={filterSide}
        header={filterTitle}
        // A set height on a phone, so the sheet does not shrink and grow as a search narrows the list.
        className={filterSide === "bottom" ? "h-[85dvh]" : undefined}
      >
        {filterPanel}
      </Sheet>

      <Sheet
        open={rosterOpen && isBelowLg}
        onOpenChange={setRosterOpen}
        title={rosterTitle(game)}
        side={rosterSide}
        header={<span className="text-label font-bold text-fg">{rosterTitle(game)}</span>}
      >
        <div className="p-2.5">
          <RosterList league={league} rosters={rosters} activePlayerId={player.id} onNavigate={() => setRosterOpen(false)} />
        </div>
      </Sheet>
    </div>
  );
}

const noop = () => {};

/**
 * What the server renders before the URL can be read: the page's defaults.
 * It is the Suspense fallback for PlayerResearchPage, so the built page is already complete.
 */
export function PlayerResearchFallback(props: PlayerResearchPageProps) {
  return <PlayerResearchView {...props} state={PLAYER_DEFAULTS} update={noop} />;
}

/** The player research page, with its stat, sample, filters, trend line and open panels kept in the URL. */
export function PlayerResearchPage(props: PlayerResearchPageProps) {
  const [params, setParams] = useQueryStates(playerParsers, { history: "replace" });
  return <PlayerResearchView {...props} state={params} update={(patch) => void setParams(patch)} />;
}
