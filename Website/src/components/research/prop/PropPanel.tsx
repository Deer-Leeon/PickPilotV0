"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { LazySheet } from "@/components/ui/LazySheet";
import type { PlayerProp, PlayerResearch, StatId } from "@/data/types";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import type { ChartMarket } from "@/lib/research/chartMarket";
import { DEFAULT_LOG_FILTER } from "@/lib/research/logFilters";
import { statNoun } from "@/lib/research/stats";
import { CustomLineControl } from "./CustomLineControl";
import { reflectChoice, reflectWindow } from "./drawerSync";
import { MarketsList } from "./MarketsList";
import { PropChartArea, type ChartAreaProps } from "./PropChartArea";
import { PropControls } from "./PropControls";
import type { PriceLook } from "./PropSides";
import { StatTabs } from "./StatTabs";

/** Lets the chart show any stat, on a custom line when none is posted. */
export interface OpenChart {
  stat: StatId;
  offered: readonly StatId[];
  /** Null when he has neither a line nor a game for the stat. */
  market: ChartMarket | null;
  /** The research as this stat reads it. */
  view: PlayerResearch;
  onLine: (line: number) => void;
  hrefFor?: (stat: StatId) => string;
}

interface PropPanelProps extends ChartAreaProps {
  league: string;
  /** The design's price tile. */
  look: PriceLook;
  /** The posted markets, best first. */
  ordered: readonly PlayerProp[];
  prop: PlayerProp | null;
  onStat: (stat: StatId) => void;
  open?: OpenChart;
}

/** One card: the market controls, the every-market drawer under them (a sheet on a phone), and the chart for the chosen market. */
export function PropPanel({ league, research, ordered, prop, choice, trend, onStat, onChoice, onTrend, look, trends, open }: PropPanelProps) {
  const [marketsOpen, setMarketsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toggle = useRef<HTMLInputElement>(null);
  const filtersToggle = useRef<HTMLInputElement>(null);
  const marketsId = useId();
  // On a phone the every-market list rises as a sheet instead of pushing the chart down.
  const inline = useMediaQuery(MEDIA.sm);
  const { player, gameLog, isHome, opponent } = research;
  const matchup = `${isHome ? "vs" : "@"} ${opponent.abbr}`;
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

  const stat = open?.stat ?? prop?.stat;
  if (!stat) {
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
  const chart = open ? open.market : prop;
  const markets = (
    <MarketsList
      look={look}
      league={league}
      playerId={player.id}
      playerName={player.name}
      matchup={matchup}
      props={ordered}
      log={gameLog}
      stat={stat}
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
        tabs={open ? <StatTabs props={ordered} value={stat} onChange={onStat} offered={open.offered} hrefFor={open.hrefFor} /> : undefined}
        custom={open?.market && open.market.start !== null ? <CustomLineControl stat={stat} line={open.market.line} start={open.market.start} onChange={open.onLine} /> : undefined}
      />
      {ordered.length > 0 ? (
        <div id={marketsId} data-markets-panel role="region" aria-label="All markets" className="mx-2 mb-2 rounded-lg bg-inset p-1.5">
          {markets}
        </div>
      ) : null}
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
      {chart ? (
        <PropChartArea
          research={open?.view ?? research}
          prop={chart}
          choice={choice}
          onChoice={onChoice}
          trend={trend}
          onTrend={onTrend}
          trends={trends}
          inline={inline}
          filtersToggle={filtersToggle}
          filtersOpen={filtersOpen}
          setFiltersOpen={setFiltersOpen}
          closeFilters={closeFilters}
        />
      ) : (
        <EmptyState title="No games to chart" description={`${player.name} has no games with ${statNoun(stat)} recorded.`} />
      )}
    </section>
  );
}
