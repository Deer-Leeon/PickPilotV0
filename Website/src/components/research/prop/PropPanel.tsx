"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { LazySheet } from "@/components/ui/LazySheet";
import type { PlayerProp, PlayerResearch, StatId } from "@/data/types";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import type { StudioTrend } from "@/lib/research/chart";
import type { SampleWindow } from "@/lib/research/sample";
import { MarketsList } from "./MarketsList";
import { PropControls } from "./PropControls";
import { PropLogChart } from "./PropLogChart";
import type { PriceLook } from "./PropSides";

interface PropPanelProps {
  league: string;
  /** The design's price tile. */
  look: PriceLook;
  /** The player's name, to lead the sentence over the chart when the page does not say it right above. */
  subject?: string;
  research: PlayerResearch;
  /** The posted markets, best first. */
  ordered: readonly PlayerProp[];
  prop: PlayerProp | null;
  window: SampleWindow;
  /** The chart's overlay. Null is none. */
  trend: StudioTrend | null;
  onStat: (stat: StatId) => void;
  onWindow: (window: SampleWindow) => void;
  onTrend: (trend: StudioTrend | null) => void;
}

/** One card: the market controls, the every-market drawer under them (a sheet on a phone), and the chart for the chosen market. */
export function PropPanel({ league, research, ordered, prop, window, trend, onStat, onWindow, onTrend, look, subject }: PropPanelProps) {
  const [marketsOpen, setMarketsOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const marketsId = useId();
  // On a phone the every-market list rises as a sheet instead of pushing the chart down.
  const inline = useMediaQuery(MEDIA.sm);
  const { player, gameLog, upcoming, isHome, opponent } = research;
  const matchup = `${isHome ? "vs" : "@"} ${opponent.abbr}`;

  if (!prop) {
    return (
      <section className="rounded-xl bg-card p-4">
        <h2 className="text-title font-semibold text-fg">Prop lines</h2>
        <p className="py-8 text-center text-body text-fg-muted">No props posted for this player yet.</p>
      </section>
    );
  }

  const closeMarkets = () => {
    setMarketsOpen(false);
    toggle.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && marketsOpen) closeMarkets();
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
    <section aria-label="Prop research" onKeyDown={onKeyDown} className="@container rounded-xl bg-card">
      <PropControls
        look={look}
        league={league}
        playerId={player.id}
        playerName={player.name}
        matchup={matchup}
        props={ordered}
        prop={prop}
        log={gameLog}
        window={window}
        onStat={onStat}
        onWindow={onWindow}
        marketsOpen={marketsOpen}
        marketsId={marketsId}
        marketsToggle={toggle}
        onToggleMarkets={() => setMarketsOpen((open) => !open)}
      />
      {marketsOpen && inline ? (
        <div id={marketsId} role="region" aria-label="All markets" className="mx-2 mb-2 rounded-lg bg-inset p-1.5">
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
      <PropLogChart
        subject={subject}
        prop={prop}
        log={gameLog}
        upcoming={upcoming}
        position={player.matchupPosition}
        window={window}
        trend={trend}
        onTrend={onTrend}
      />
    </section>
  );
}
