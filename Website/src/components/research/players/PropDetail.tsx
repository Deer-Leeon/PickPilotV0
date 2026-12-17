"use client";

import type { ReactNode } from "react";
import { PropPanel } from "@/components/research/prop/PropPanel";
import type { PriceLook } from "@/components/research/prop/PropSides";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { PlayerGameLogEntry, PlayerResearch } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { lastName } from "@/lib/format";
import { broadcastMarket, type BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { propLogBars, type PropLogGame } from "@/lib/research/broadcast/propLog";
import { applyLogFilters, effectiveChoice, exactWindow, serializeLogFilters } from "@/lib/research/logFilters";
import { propWindowGames } from "@/lib/research/propWindows";
import type { PropCategory } from "@/lib/research/broadcast/propQueue";
import { POSITION_GROUP_NAMES } from "@/lib/research/studio/breakdownLabels";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { hasAverage } from "@/lib/research/stats";
import { routes, type BroadcastPlayerTab } from "@/lib/routes";
import { teammateAbsences } from "@/lib/research/standOuts/signals";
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

/** Tonight's points line and this season's games. Null when no points line is posted. */
function ownPoints(research: PlayerResearch, name: string) {
  const line = research.props.find((item) => item.stat === "PTS")?.line;
  if (line === undefined) return null;
  return { games: research.gameLog, line, name: lastName(name) };
}

/** Teammates ruled out tonight, in the injury report's order. */
function outTonight(research: PlayerResearch) {
  const side = research.isHome ? research.rosters.home : research.rosters.away;
  const ids = new Set(research.upcoming.teammatesOut);
  return side.injuries.filter((entry) => entry.status === "OUT" && ids.has(entry.id));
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
  /** Change player, beside the name while the roster column is hidden. */
  changePlayer?: ReactNode;
  /** The page names the game, so the line under the name keeps the position only. */
  hideMatchup?: boolean;
  /** His next game, on the same row as his name. */
  game?: ReactNode;
  /** The lineup across from him is still expected, not locked. */
  expected?: boolean;
  state: PropsParams;
  onSwap: () => void;
}

export function PropDetail({ league, player, partner, tip, research, researchFor, state, look, displayName = false, changePlayer, hideMatchup = false, game, expected = false, onSwap }: PropDetailProps) {
  const { params, setParams, sample, filters, tab } = state;
  const loaded = research && research.player.id === player.id ? research : null;
  const ordered = loaded ? orderProps(loaded.props, loaded.gameLog) : [];
  const featured = player.prop?.stat ?? null;
  const prop = broadcastMarket(ordered, featured, params.stat);
  const defaultStat = broadcastMarket(ordered, featured, null)?.stat ?? null;
  const tonight = loaded?.opponent.abbr ?? player.opponentAbbr;
  const choice = effectiveChoice(sample, filters, tonight);
  const currentLog = loaded ? loaded.gameLog.map(windowGame) : player.log.map((game) => ({ ...game, opponentAbbr: game.opp ?? "" }));
  const priorLog = loaded ? loaded.priorLog.map(windowGame) : [];
  const windowGames = loaded
    ? applyLogFilters(loaded.gameLog, loaded.priorLog, loaded.missedLog, choice).games.map(windowGame)
    : propWindowGames(currentLog, priorLog, tonight, sample);
  const bars = prop ? propLogBars(windowGames, prop.stat, prop.line, "season") : [];
  const absences = loaded && prop && hasAverage(prop.stat) ? teammateAbsences(loaded.gameLog, prop.stat, outTonight(loaded)) : [];
  const hrefFor = (patch: Record<string, string | null>) =>
    routes.studioPlayersBoard(league, params as Record<string, string | null | undefined>, patch);
  useLocateStandOut((targets, event) => {
    if (tab === "zones" || !targets[0]?.startsWith(standOutTargets.split("zone", ""))) return;
    event.preventDefault();
    void setParams({ tab: null });
  });

  return (
    <div className={displayName ? "flex flex-col gap-6" : "flex flex-col gap-4"}>
      <PropPlayerHeader player={player} tip={tip} display={displayName} absences={absences} action={changePlayer} game={game} hideMatchup={hideMatchup} />
      {loaded ? (
        <PropPanel
          league={league}
          look={look}
          research={loaded}
          ordered={ordered}
          prop={prop}
          choice={choice}
          trend={params.trend}
          onStat={(stat) => void setParams({ stat: stat === defaultStat ? null : stat })}
          onChoice={(next) => {
            const preset = exactWindow(next, tonight);
            void setParams({ window: preset, filters: preset ? null : serializeLogFilters(next) });
          }}
          onTrend={(trend) => void setParams({ trend })}
        />
      ) : researchFor === player.id ? (
        <EmptyState className="rounded-xl bg-card" title="No research yet" description={`${player.name} has no game log or lines to chart.`} />
      ) : (
        <Skeleton className="h-96 rounded-xl" />
      )}
      <ButtonTabs
        label="Below the chart"
        tabs={TABS}
        value={tab}
        onChange={(next) => void setParams({ tab: next === "zones" ? null : next })}
        hrefFor={(next) => hrefFor({ tab: next === "zones" ? null : next })}
        size="md"
      />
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
            statHref={(stat) => hrefFor({ stat: !ordered.some((item) => item.stat === stat) || stat === defaultStat ? null : stat })}
            onSwap={onSwap}
            swapHref={partner ? hrefFor({ player: partner.id, game: null, stat: null }) : ""}
            onShowLog={() => void setParams({ tab: "log" })}
            showLogHref={hrefFor({ tab: "log" })}
            onOpenPlayer={(id, playedOn) =>
              void setParams({
                player: id,
                date: playedOn,
                game: null,
                stat: null,
                window: null,
                trend: null,
                filters: null,
                tab: null,
                q: null,
                sort: null,
                cat: null,
                compare: null,
              })
            }
            expected={expected}
            defense={
              loaded
                ? {
                    comps: loaded.similar,
                    group: POSITION_GROUP_NAMES[loaded.player.positionGroup],
                    opponent: loaded.opponent.abbr,
                    own: ownPoints(loaded, player.name),
                  }
                : null
            }
          />
        ) : prop ? (
          <PropLogSummary log={currentLog} prior={priorLog} bars={bars} stat={prop.stat} line={prop.line} />
        ) : loaded ? (
          <EmptyState className="rounded-xl bg-card" title="No game log" description="The log appears once a line is posted." />
        ) : null}
      </div>
    </div>
  );
}
