"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { LazySheet } from "@/components/ui/LazySheet";
import type { PlayerProp, PlayerResearch, StatId } from "@/data/types";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import type { StudioTrend } from "@/lib/research/chart";
import { DEFAULT_LOG_FILTER, isDefaultLogFilter, type LogFilterChoice } from "@/lib/research/logFilters";
import { reflectChoice, reflectWindow } from "./drawerSync";
import { defenseGroup, defenseGroupLabel } from "@/lib/research/oppRanks";
import { FilterDrawer, type DrawerTeammate } from "./FilterDrawer";
import { MarketsList } from "./MarketsList";
import { PropControls } from "./PropControls";
import { PropLogChart } from "./PropLogChart";
import type { PriceLook } from "./PropSides";

function teamMates(research: PlayerResearch): DrawerTeammate[] {
  const side = research.isHome ? research.rosters.home : research.rosters.away;
  const seen = new Set<string>();
  return [...side.starters, ...side.bench].flatMap((entry) => {
    const person = entry.player;
    if (person.id === research.player.id || seen.has(person.id)) return [];
    seen.add(person.id);
    return [{ id: person.id, name: person.name, headshotKey: person.headshotKey }];
  });
}

interface PropPanelProps {
  league: string;
  /** The design's price tile. */
  look: PriceLook;
  research: PlayerResearch;
  /** The posted markets, best first. */
  ordered: readonly PlayerProp[];
  prop: PlayerProp | null;
  choice: LogFilterChoice;
  /** The chart's overlay. Null is none. */
  trend: StudioTrend | null;
  onStat: (stat: StatId) => void;
  onChoice: (choice: LogFilterChoice) => void;
  onTrend: (trend: StudioTrend | null) => void;
  trends?: readonly StudioTrend[];
}

/** One card: the market controls, the every-market drawer under them (a sheet on a phone), and the chart for the chosen market. */
export function PropPanel({ league, research, ordered, prop, choice, trend, onStat, onChoice, onTrend, look, trends }: PropPanelProps) {
  const [marketsOpen, setMarketsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toggle = useRef<HTMLInputElement>(null);
  const filtersToggle = useRef<HTMLInputElement>(null);
  const marketsId = useId();
  // On a phone the every-market list rises as a sheet instead of pushing the chart down.
  const inline = useMediaQuery(MEDIA.sm);
  const { player, gameLog, upcoming, isHome, opponent } = research;
  const matchup = `${isHome ? "vs" : "@"} ${opponent.abbr}`;
  const teammates = teamMates(research);
  const defense = defenseGroupLabel(defenseGroup(player.position));
  // The button's own handler can miss. This still hears the press and clears the saved filter.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest("[data-clear-filters]")) return;
      reflectChoice(DEFAULT_LOG_FILTER);
      reflectWindow("l10");
      onChoice(DEFAULT_LOG_FILTER);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [onChoice]);

  if (!prop) {
    return (
      <section className="rounded-xl bg-card p-4">
        <h2 className="text-title font-semibold text-fg">Prop lines</h2>
        <p className="py-8 text-center text-body text-fg-muted">No props posted for this player yet.</p>
      </section>
    );
  }

  const closeMarkets = () => {
    if (toggle.current) toggle.current.checked = false;
    setMarketsOpen(false);
    toggle.current?.focus();
  };
  const closeFilters = () => {
    if (filtersToggle.current) filtersToggle.current.checked = false;
    setFiltersOpen(false);
    filtersToggle.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    if (filtersToggle.current?.checked) closeFilters();
    else if (toggle.current?.checked) closeMarkets();
  };
  const markets = (
    <MarketsList
      look={look}
      league={league}
      playerId={player.id}
      playerName={player.name}
      matchup={matchup}
      props={ordered}
      log={gameLog}
      stat={prop.stat}
      onSelect={(stat) => {
        onStat(stat);
        closeMarkets();
      }}
    />
  );

  return (
    // Escape closes the drawer from anywhere in the controls or the list.
    <section aria-label="Prop research" onKeyDown={onKeyDown} data-prop-markets className="@container rounded-xl bg-card">
      <PropControls
        look={look}
        league={league}
        playerId={player.id}
        playerName={player.name}
        matchup={matchup}
        props={ordered}
        prop={prop}
        log={gameLog}
        onStat={onStat}
        marketsId={marketsId}
        marketsToggle={toggle}
        onToggleMarkets={setMarketsOpen}
      />
      <div id={marketsId} data-markets-panel role="region" aria-label="All markets" className="mx-2 mb-2 rounded-lg bg-inset p-1.5">
        {markets}
      </div>
      <LazySheet
        open={marketsOpen && !inline}
        onOpenChange={(open) => {
          if (!open) setMarketsOpen(false);
        }}
        title="All markets"
        side="bottom"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          toggle.current?.focus();
        }}
      >
        <div className="p-2">{markets}</div>
      </LazySheet>
      <div className="relative" data-prop-filters>
        <div data-prop-filter-grid className="min-w-0">
          <div className="min-w-0 overflow-hidden">
            <PropLogChart
              prop={prop}
              log={gameLog}
              priorLog={research.priorLog}
              missedLog={research.missedLog}
              opponentAbbr={opponent.abbr}
              upcoming={upcoming}
              position={player.matchupPosition}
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
              choice={choice}
              tonight={opponent.abbr}
              teammates={teammates}
              stat={prop.stat}
              defense={defense}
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
        <FilterDrawer current={gameLog} prior={research.priorLog} choice={choice} tonight={opponent.abbr} teammates={teammates} stat={prop.stat} defense={defense} onChange={onChoice} />
      </LazySheet>
    </section>
  );
}
