"use client";

import { useMemo, type ReactNode } from "react";
import { PropPanel } from "@/components/research/prop/PropPanel";
import type { PriceLook } from "@/components/research/prop/PropSides";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { PlayerGameLogEntry, PlayerResearch, StatId } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { lastName } from "@/lib/format";
import { worded } from "@/lib/research/propWording";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { propLogBars, type PropLogGame } from "@/lib/research/broadcast/propLog";
import { chartMarket, chartResearch, chartStat, defaultChartStat, offeredChartStats } from "@/lib/research/chartMarket";
import { writeCustomLine } from "@/lib/research/customLine";
import { applyLogFilters, chartAddress, choiceForWindow, effectiveChoice, openingChoice, openingWindow } from "@/lib/research/logFilters";
import { POSITION_GROUP_NAMES } from "@/lib/research/studio/breakdownLabels";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import { boxStats, hasForm, statNoun } from "@/lib/research/stats";
import { routes, type BroadcastPlayerTab } from "@/lib/routes";
import { teammateAbsences } from "@/lib/research/standOuts/signals";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { isCourtStat } from "./CourtCompareStage";
import { PropLogSummary } from "./PropLogSummary";
import { PropPlayerHeader } from "./PropPlayerHeader";
import type { PropsParams } from "./propsParams";
import { ShotZonesTab } from "./ShotZonesTab";

const TABS: readonly { value: BroadcastPlayerTab; label: string }[] = [
  { value: "zones", label: "Shot zones" },
  { value: "log", label: "Game log" },
];

/** Tonight's points line and this season's games. Null when no points line is posted. */
function ownPoints(research: PlayerResearch, name: string) {
  const line = research.props.find((item) => item.stat === "PTS")?.line;
  if (line === undefined) return null;
  return { games: research.gameLog, line, name: lastName(name) };
}

/** Teammates ruled out tonight, in the injury report's order. The log packs site slugs, not injury ids. */
function outTonight(research: PlayerResearch) {
  const side = research.isHome ? research.rosters.home : research.rosters.away;
  const ids = new Set(research.upcoming.teammatesOut);
  return side.injuries.flatMap((entry) => (entry.status === "OUT" && ids.has(entry.id) && entry.playerId ? [{ id: entry.playerId, playerName: entry.playerName }] : []));
}

/** The log the chart's windows already understand: this season's row, plus the opponent abbreviation. */
function windowGame(item: PlayerGameLogEntry): PropLogGame & { opponentAbbr: string } {
  return {
    id: item.id,
    date: item.date,
    opp: item.opponentAbbr,
    opponentAbbr: item.opponentAbbr,
    isHome: item.isHome,
    ...boxStats(item),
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
  /** Takes over a change of charted stat, given the market the chart starts on. */
  onStat: (stat: StatId, defaultStat: StatId | null) => void;
  statHref: (stat: StatId, defaultStat: StatId | null) => string;
  /** The stats the night offers. */
  offered: readonly StatId[];
  onSwap: () => void;
  swapHref: string;
}

export function PropDetail({ league, player, partner, tip, research, researchFor, state, look, displayName = false, changePlayer, hideMatchup = false, game, expected = false, onStat, statHref, offered, onSwap, swapHref }: PropDetailProps) {
  const { params, setParams, sample, filters, tab } = state;
  const loaded = research && research.player.id === player.id ? research : null;
  const ordered = useMemo(() => (loaded ? orderProps(loaded.props, loaded.gameLog) : []), [loaded]);
  const featured = player.prop?.stat ?? null;
  const stats = useMemo(() => (loaded ? offeredChartStats(loaded, offered) : offered), [loaded, offered]);
  const stat = chartStat(params, stats, featured);
  const defaultStat = defaultChartStat(featured);
  const view = useMemo(() => (loaded ? chartResearch(loaded, stat) : null), [loaded, stat]);
  const market = useMemo(() => (loaded ? chartMarket(loaded, stat, params.line) : null), [loaded, stat, params.line]);
  const changeStat = (next: StatId) => {
    if (next !== stat) onStat(next, defaultStat);
  };
  const linkTo = (next: StatId) => statHref(next, defaultStat);
  const tonight = loaded?.opponent.abbr ?? player.opponentAbbr;
  const opening = loaded ? openingWindow(loaded.gameLog, loaded.priorLog, loaded.olderLog) : "l10";
  const choice = filters ? effectiveChoice(sample ?? "l10", filters, tonight) : sample ? choiceForWindow(sample, tonight) : loaded ? openingChoice(loaded.gameLog, loaded.priorLog, loaded.olderLog, tonight) : choiceForWindow("l10", tonight);
  const currentLog = view ? view.gameLog.map(windowGame) : [];
  const priorLog = view ? view.priorLog.map(windowGame) : [];
  const olderLog = view ? (view.olderLog ?? []).map(windowGame) : [];
  const windowGames = view ? applyLogFilters(view.gameLog, view.priorLog, view.missedLog, choice, view.olderLog ?? []).games.map(windowGame) : [];
  const bars = market ? propLogBars(windowGames, market.stat, market.line, "season") : [];
  const absences = view && market?.prop && hasForm(stat) ? teammateAbsences(view.gameLog, stat, outTonight(view)) : [];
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
      {loaded && view ? (
        <PropPanel
          league={league}
          look={look}
          research={loaded}
          ordered={ordered}
          prop={market?.prop ?? null}
          open={{
            stat,
            offered: stats,
            market,
            view,
            onLine: (line) => void setParams({ line: market?.start == null ? null : writeCustomLine(line, market.start) }),
            hrefFor: linkTo,
          }}
          choice={choice}
          trend={params.trend}
          onStat={changeStat}
          onChoice={(next) => {
            void setParams(chartAddress(next, tonight, opening));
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
            stat={isCourtStat(stat) ? stat : null}
            onStat={(next) => {
              if (stats.includes(next)) changeStat(next);
            }}
            statHref={(next) => (stats.includes(next) && next !== stat ? linkTo(next) : hrefFor({}))}
            onSwap={onSwap}
            swapHref={swapHref}
            onShowLog={() => void setParams({ tab: "log" })}
            showLogHref={hrefFor({ tab: "log" })}
            onOpenPlayer={(id, playedOn) =>
              void setParams({
                player: id,
                date: playedOn,
                game: null,
                only: null,
                stat: null,
                window: null,
                trend: null,
                filters: null,
                tab: null,
                q: null,
                sort: null,
                games: null,
                cats: null,
                sample: null,
                find: null,
                cat: null,
                line: null,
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
        ) : market ? (
          <PropLogSummary log={currentLog} prior={priorLog} older={olderLog} bars={bars} stat={market.stat} line={market.line} words={market.prop ? worded(market.prop) : undefined} />
        ) : loaded ? (
          <EmptyState className="rounded-xl bg-card" title="No game log" description={`${player.name} has no games with ${statNoun(stat)} recorded.`} />
        ) : null}
      </div>
    </div>
  );
}
