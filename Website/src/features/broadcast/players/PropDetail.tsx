"use client";

import { PropPanel } from "@/components/research/prop/PropPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { PlayerResearch } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { broadcastMarket, type BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { propLogBars } from "@/lib/research/broadcast/propLog";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import type { BroadcastPlayerTab } from "@/lib/routes";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { BROADCAST_ODDS } from "../shared/broadcastOdds";
import { PropLogSummary } from "./PropLogSummary";
import { PropPlayerHeader } from "./PropPlayerHeader";
import type { PropsParams } from "./propsParams";
import { ShotZonesTab } from "./ShotZonesTab";

const TABS: readonly { value: BroadcastPlayerTab; label: string }[] = [
  { value: "log", label: "Game log" },
  { value: "zones", label: "Shot zones" },
];

type CourtStat = Exclude<PropCategory, "ALL">;

interface PropDetailProps {
  league: string;
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  tip: string | null;
  /** The research the server loaded, and whose it is. A different player means his is on the way. */
  research: PlayerResearch | null;
  researchFor: string | null;
  state: PropsParams;
  courtStat: CourtStat;
  onCourtStat: (stat: CourtStat) => void;
  onSwap: () => void;
  onClearPartner: () => void;
}

/** The player in front: who he is, the chart for the market in the URL, then his game log or his shot zones. */
export function PropDetail({ league, player, partner, tip, research, researchFor, state, courtStat, onCourtStat, onSwap, onClearPartner }: PropDetailProps) {
  const { params, setParams, sample, tab } = state;
  const loaded = research && research.player.id === player.id ? research : null;
  const ordered = loaded ? orderProps(loaded.props, loaded.gameLog) : [];
  const featured = player.prop?.stat ?? null;
  const prop = broadcastMarket(ordered, featured, params.stat);
  const defaultStat = broadcastMarket(ordered, featured, null)?.stat ?? null;
  const bars = prop ? propLogBars(player.log, prop.stat, prop.line, sample) : [];
  useLocateStandOut((targets, event) => {
    if (tab === "zones" || !targets[0]?.startsWith(standOutTargets.split("zone", ""))) return;
    event.preventDefault();
    void setParams({ tab: "zones" });
  });

  return (
    <div className="flex flex-col gap-4">
      <PropPlayerHeader player={player} tip={tip} research={loaded} />
      {loaded ? (
        <PropPanel
          league={league}
          look={BROADCAST_ODDS}
          subject={player.name}
          research={loaded}
          ordered={ordered}
          prop={prop}
          window={sample}
          trend={params.trend}
          onStat={(stat) => void setParams({ stat: stat === defaultStat ? null : stat })}
          onWindow={(window) => void setParams({ window })}
          onTrend={(trend) => void setParams({ trend })}
        />
      ) : researchFor === player.id ? (
        <EmptyState className="rounded-xl bg-card" title="No research yet" description={`${player.name} has no game log or lines to chart.`} />
      ) : (
        <Skeleton className="h-96 rounded-xl" />
      )}
      <ButtonTabs label="Below the chart" tabs={TABS} value={tab} onChange={(next) => void setParams({ tab: next })} size="md" />
      <div role="tabpanel" aria-label={tab === "log" ? "Game log" : "Shot zones"}>
        {tab === "zones" ? (
          <ShotZonesTab
            league={league}
            player={player}
            partner={partner}
            stat={courtStat}
            onStat={onCourtStat}
            onSwap={onSwap}
            onClearPartner={onClearPartner}
            onShowLog={() => void setParams({ tab: "log" })}
          />
        ) : prop ? (
          <PropLogSummary log={player.log} bars={bars} stat={prop.stat} line={prop.line} />
        ) : loaded ? (
          <EmptyState className="rounded-xl bg-card" title="No game log" description="The log appears once a line is posted." />
        ) : null}
      </div>
    </div>
  );
}
