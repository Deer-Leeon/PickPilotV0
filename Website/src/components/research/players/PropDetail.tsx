"use client";

import { PropPanel } from "@/components/research/prop/PropPanel";
import type { PriceLook } from "@/components/research/prop/PropSides";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { PlayerGameLogEntry, PlayerResearch } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { broadcastMarket, type BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { propLogBars, type PropLogGame } from "@/lib/research/broadcast/propLog";
import { propWindowGames } from "@/lib/research/propWindows";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import type { BroadcastPlayerTab } from "@/lib/routes";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { PropLogSummary } from "./PropLogSummary";
import { PropPlayerHeader } from "./PropPlayerHeader";
import type { PropsParams } from "./propsParams";
import { ShotZonesTab } from "./ShotZonesTab";

const TABS: readonly { value: BroadcastPlayerTab; label: string }[] = [
  { value: "zones", label: "Shot zones" },
  { value: "log", label: "Game log" },
];

type CourtStat = Exclude<PropCategory, "ALL">;

function isCourtStat(stat: string | null | undefined): stat is CourtStat {
  return stat === "PTS" || stat === "REB" || stat === "AST" || stat === "3PM" || stat === "RA";
}

/** The log the chart's windows already understand: this season's row, plus the opponent abbreviation. */
function windowGame(item: PlayerGameLogEntry): PropLogGame & { opponentAbbr: string } {
  return {
    id: item.id,
    date: item.date,
    opp: item.opponentAbbr,
    opponentAbbr: item.opponentAbbr,
    isHome: item.isHome,
    pts: item.pts,
    reb: item.reb,
    ast: item.ast,
    threes: item.threes,
  };
}

interface PropDetailProps {
  league: string;
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  tip: string | null;
  /** The research the server loaded, and whose it is. A different player means his is on the way. */
  research: PlayerResearch | null;
  researchFor: string | null;
  /** How the Over and Under prices are drawn. Studio and Broadcast each pass their own. */
  look: PriceLook;
  /** Studio's headline face on the player's name. */
  displayName?: boolean;
  state: PropsParams;
  onSwap: () => void;
  onClearPartner: () => void;
}

export function PropDetail({ league, player, partner, tip, research, researchFor, state, look, displayName = false, onSwap, onClearPartner }: PropDetailProps) {
  const { params, setParams, sample, tab } = state;
  const loaded = research && research.player.id === player.id ? research : null;
  const ordered = loaded ? orderProps(loaded.props, loaded.gameLog) : [];
  const featured = player.prop?.stat ?? null;
  const prop = broadcastMarket(ordered, featured, params.stat);
  const defaultStat = broadcastMarket(ordered, featured, null)?.stat ?? null;
  const currentLog = loaded ? loaded.gameLog.map(windowGame) : player.log.map((game) => ({ ...game, opponentAbbr: game.opp ?? "" }));
  const priorLog = loaded ? loaded.priorGameLog.map(windowGame) : [];
  const windowGames = propWindowGames(currentLog, priorLog, loaded?.opponent.abbr ?? player.opponentAbbr, sample);
  const bars = prop ? propLogBars(windowGames, prop.stat, prop.line, "season") : [];
  const tableLog = sample === "h2h" || sample === "prior" ? [...priorLog, ...currentLog] : currentLog;
  useLocateStandOut((targets, event) => {
    if (tab === "zones" || !targets[0]?.startsWith(standOutTargets.split("zone", ""))) return;
    event.preventDefault();
    void setParams({ tab: null });
  });

  return (
    <div className={displayName ? "flex flex-col gap-6" : "flex flex-col gap-4"}>
      <PropPlayerHeader player={player} tip={tip} display={displayName} />
      {loaded ? (
        <PropPanel
          league={league}
          look={look}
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
      <ButtonTabs label="Below the chart" tabs={TABS} value={tab} onChange={(next) => void setParams({ tab: next === "zones" ? null : next })} size="md" />
      <div role="tabpanel" aria-label={tab === "log" ? "Game log" : "Shot zones"}>
        {tab === "zones" ? (
          <ShotZonesTab
            league={league}
            player={player}
            partner={partner}
            stat={isCourtStat(prop?.stat) ? prop.stat : null}
            onStat={(stat) => {
              if (!ordered.some((item) => item.stat === stat)) return;
              void setParams({ stat: stat === defaultStat ? null : stat });
            }}
            onSwap={onSwap}
            onClearPartner={onClearPartner}
            onShowLog={() => void setParams({ tab: "log" })}
          />
        ) : prop ? (
          <PropLogSummary log={tableLog} bars={bars} stat={prop.stat} line={prop.line} />
        ) : loaded ? (
          <EmptyState className="rounded-xl bg-card" title="No game log" description="The log appears once a line is posted." />
        ) : null}
      </div>
    </div>
  );
}
