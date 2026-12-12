"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { PropDetail } from "@/components/research/players/PropDetail";
import { PlayerChange, PropRoster } from "@/components/research/players/PropRoster";
import { usePropsParams } from "@/components/research/players/propsParams";
import { usePropSelection } from "@/components/research/players/usePropSelection";
import { useSettledPlayer } from "@/components/research/players/useSettledPlayer";
import { useRecentStore } from "@/components/shell/recentStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { SourceMark } from "@/components/ui/SourceMark";
import type { Game, League, PlayerResearch, SlateDate, StatId } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { STUDIO_PRICE_LOOK } from "../shared/OddsButton";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { PlayerGameBar } from "./PlayerGameBar";
import { usePlayerNight } from "./playerNightStore";

/** Tonight's props, in the broadcast arrangement: the roster beside one player's chart, then his shot zones or game log. */
export function StudioPlayersScreen({
  league,
  dates,
  date,
  today,
  night,
  games,
  researchById,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  night: readonly Game[];
  games: readonly BroadcastPropGame[];
  /** Research for every player on this night, so a new name does not wait on the server. */
  researchById: Readonly<Record<string, PlayerResearch>>;
}) {
  const state = usePropsParams();
  const matchupHref = useMatchupHref(league.id);
  const { setParams, query, category, sort } = state;
  const pick = usePropSelection(games, today, state);
  const hasPlayers = games.some((game) => game.players.length > 0);
  const setLastPlayer = useRecentStore((store) => store.setLastPlayer);
  const playerGame = games.find((game) => game.players.some((player) => player.id === pick.selectedId)) ?? null;
  const playerGameId = playerGame?.id;
  useEffect(() => {
    if (pick.selectedId && playerGameId) setLastPlayer({ id: pick.selectedId, gameId: playerGameId, date });
  }, [pick.selectedId, playerGameId, date, setLastPlayer]);
  const activeGameId = pick.activeGame?.id ?? null;
  const activeGame = night.find((game) => game.id === activeGameId);
  const dated = date === today ? undefined : date;
  const { selected, partner } = pick;
  const research = pick.selectedId ? (researchById[pick.selectedId] ?? null) : null;
  const featured = useMemo(() => {
    const stats: Record<string, StatId> = {};
    for (const game of games) {
      for (const player of game.players) {
        if (player.prop) stats[player.id] = player.prop.stat;
      }
    }
    return stats;
  }, [games]);
  const publish = usePlayerNight((store) => store.publish);
  useLayoutEffect(() => {
    publish({ date, today, fallbackId: pick.fallbackId, research: researchById, featured });
  }, [publish, date, today, pick.fallbackId, researchById, featured]);
  const settled = useSettledPlayer({
    selected,
    partner,
    research,
    researchFor: research?.player.id ?? null,
    partnerFor: partner?.id ?? null,
    tip: playerGame?.tip ?? null,
  });
  const shown = settled;
  const roster = {
    brief: true,
    league: league.id,
    game: pick.rosterGame,
    side: pick.side,
    selectedId: pick.selectedId,
    query,
    category,
    sort,
    onQuery: (value: string) => void setParams({ q: value.trim() ? value : null }),
    onCategory: (value: typeof category) => void setParams({ cat: value === "ALL" ? null : value }),
    onSort: (value: typeof sort) => void setParams({ sort: value === "slate" ? null : value }),
    onSide: pick.setSide,
    onSelect: pick.chooseFromRoster,
  };
  const changePlayer = <PlayerChange current={selected} touch {...roster} />;
  const page = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  useScrollMemory(detail, "detail");
  const gameLead = activeGame ? { label: "Research matchup", href: matchupHref(activeGame, dated, night[0]?.id) } : undefined;
  const nextGame = activeGame ? <PlayerGameBar game={activeGame} night={night} onSelect={pick.selectGame} lead={gameLead} /> : null;
  const expected = playerGame?.lineup === "projected";

  return (
    <div className="@container/page flex min-h-0 min-w-0 flex-1 flex-col font-sans [&_.font-mono]:font-sans">
      <StudioPageHeader
        dates={dates}
        selectedDate={date}
        onSelectDate={pick.selectDate}
        mark={<SourceMark source="pulled" />}
        game={{
          night,
          selectedId: activeGameId,
          onSelect: pick.selectGame,
          lead: gameLead,
          wideOnly: true,
        }}
        player={hasPlayers ? (shown?.player.name ?? selected?.name) : null}
        playerFrom="lg"
      />
      {/* On a phone the page scrolls as one under the header; from @3xl the roster and the chart scroll on their own. */}
      <div ref={page} data-page-scroller className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset @3xl:overflow-hidden">
        {!hasPlayers ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="No props posted"
              description={date === today ? "The roster appears once tonight's rotations are up." : "The roster appears once this night's rotations are up."}
            />
          </div>
        ) : (
          <div className="flex flex-1 flex-col @3xl:min-h-0 @3xl:flex-row">
            <PropRoster {...roster} />
            <div ref={detail} data-page-scroller className="@container min-w-0 flex-1 p-4 @3xl:overflow-y-auto sm:p-5">
              {shown ? (
                <PropDetail
                  league={league.id}
                  player={shown.player}
                  partner={shown.partner}
                  tip={shown.tip}
                  research={shown.research}
                  researchFor={shown.player.id}
                  state={state}
                  look={STUDIO_PRICE_LOOK}
                  displayName
                  changePlayer={changePlayer}
                  hideMatchup={!!activeGame}
                  game={nextGame}
                  expected={expected}
                  onSwap={pick.swap}
                />
              ) : selected ? (
                <PropDetail
                  league={league.id}
                  player={selected}
                  partner={partner}
                  tip={playerGame?.tip ?? null}
                  research={research}
                  researchFor={research?.player.id ?? null}
                  state={state}
                  look={STUDIO_PRICE_LOOK}
                  displayName
                  changePlayer={changePlayer}
                  hideMatchup={!!activeGame}
                  game={nextGame}
                  expected={expected}
                  onSwap={pick.swap}
                />
              ) : (
                <div className="flex flex-col items-start gap-4">
                  {changePlayer}
                  <EmptyState
                    className="w-full rounded-xl bg-card"
                    title="No player posted"
                    description={date === today ? "The chart appears once a rotation is on tonight's slate." : "The chart appears once a rotation is on this night's slate."}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
