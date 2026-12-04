"use client";

import type { PlayerResearch, StatId } from "@/data/types";
import { orderProps, pickProp } from "@/lib/research/studio/studioPlayer";
import { useStudioPlayerView } from "../studioParams";
import { StudioMatchupCard } from "./StudioMatchupCard";
import { StudioPlayerHero } from "./StudioPlayerHero";
import { PropPanel } from "@/components/research/prop/PropPanel";
import { STUDIO_PRICE_LOOK } from "../shared/OddsButton";

/** One player: who he is, the chosen market over the chosen window, then the matchup breakdown under the chart. */
export function StudioPlayerResearch({ league, research, date }: { league: string; research: PlayerResearch; date?: string }) {
  const { stat, window, breakdown, trend, setStat, setWindow, setBreakdown, setTrend } = useStudioPlayerView();
  const ordered = orderProps(research.props, research.gameLog);
  const prop = pickProp(ordered, stat);
  // The best market is the default, so choosing it again leaves the URL bare.
  const chooseStat = (next: StatId) => setStat(next === ordered[0]?.stat ? null : next);

  return (
    <div className="space-y-4">
      <StudioPlayerHero league={league} research={research} date={date} />
      <PropPanel
        look={STUDIO_PRICE_LOOK}
        league={league}
        research={research}
        ordered={ordered}
        prop={prop}
        window={window}
        trend={trend}
        onStat={chooseStat}
        onWindow={setWindow}
        onTrend={setTrend}
      />
      <StudioMatchupCard research={research} tab={breakdown} onTabChange={setBreakdown} />
    </div>
  );
}
