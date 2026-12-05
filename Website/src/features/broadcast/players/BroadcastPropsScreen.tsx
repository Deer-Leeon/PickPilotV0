"use client";

import { useEffect } from "react";
import { PropDetail } from "@/components/research/players/PropDetail";
import { PropRoster } from "@/components/research/players/PropRoster";
import { usePropsParams } from "@/components/research/players/propsParams";
import { usePropSelection } from "@/components/research/players/usePropSelection";
import { useRecentStore } from "@/components/shell/recentStore";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, PlayerResearch, SlateDate } from "@/data/types";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { BROADCAST_ODDS } from "../shared/broadcastOdds";
import { BroadcastContextBar } from "../shell/BroadcastContextBar";
import { useBroadcastMatchupHref } from "../useBroadcastMatchupHref";

/** Tonight's props: the game's roster beside one player's chart, with his game log or shot zones under it. */
export function BroadcastPropsScreen({
  league,
  dates,
  date,
  today,
  night,
  games,
  research,
  researchFor,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  /** The date's games, for the context bar. */
  night: readonly Game[];
  games: readonly BroadcastPropGame[];
  /** The selected player's research, loaded by the server for `researchFor`. */
  research: PlayerResearch | null;
  researchFor: string | null;
}) {
  const state = usePropsParams();
  const matchupHref = useBroadcastMatchupHref(league.id);
  const { setParams, query, category, sort, tab } = state;
  const pick = usePropSelection(games, today, state);
  const hasPlayers = games.some((game) => game.players.length > 0);
  const setLastPlayer = useRecentStore((store) => store.setLastPlayer);
  const playerGame = games.find((game) => game.players.some((player) => player.id === pick.selectedId)) ?? null;
  const playerGameId = playerGame?.id;
  useEffect(() => {
    if (pick.selectedId && playerGameId) setLastPlayer({ id: pick.selectedId, gameId: playerGameId, date });
  }, [pick.selectedId, playerGameId, date, setLastPlayer]);
  const activeGameId = pick.activeGame?.id ?? null;
  const dated = date === today ? undefined : date;
  const zones = tab === "zones";
  const { selected, partner } = pick;

  return (
    <>
      <BroadcastContextBar
        dates={dates}
        selectedDate={date}
        onSelectDate={pick.selectDate}
        game={{
          night,
          selectedId: activeGameId,
          onSelect: pick.selectGame,
          lead: activeGameId ? { label: "Research matchup", href: matchupHref(activeGameId, dated) } : undefined,
        }}
        player={selected?.name}
      />
      {!hasPlayers ? (
        <div className="flex flex-1 items-center justify-center bg-inset">
          <EmptyState title="No props posted" description="The roster appears once tonight's rotations are up." />
        </div>
      ) : (
        <div className="flex flex-1 flex-col bg-inset @3xl:min-h-0 @3xl:flex-row">
          <PropRoster
            current={selected}
            league={league.id}
            game={pick.rosterGame}
            side={pick.side}
            selectedId={pick.selectedId}
            query={query}
            category={category}
            sort={sort}
            onQuery={(value) => void setParams({ q: value.trim() ? value : null })}
            onCategory={(value) => void setParams({ cat: value === "ALL" ? null : value })}
            onSort={(value) => void setParams({ sort: value === "slate" ? null : value })}
            onSide={pick.setSide}
            onSelect={pick.chooseFromRoster}
            {...(zones
              ? {
                  compareId: partner?.id ?? null,
                  onCompare: pick.compareWith,
                }
              : {})}
          />
          <div className="@container min-w-0 flex-1 p-3 @3xl:overflow-y-auto @5xl:p-4">
            {selected ? (
              <PropDetail
                league={league.id}
                player={selected}
                partner={partner}
                tip={playerGame?.tip ?? null}
                research={research}
                researchFor={researchFor}
                state={state}
                look={BROADCAST_ODDS}
                onSwap={pick.swap}
                onClearPartner={pick.clearPartner}
              />
            ) : (
              <EmptyState className="rounded-xl bg-card" title="No player posted" description="The chart appears once a rotation is on tonight's slate." />
            )}
          </div>
        </div>
      )}
    </>
  );
}
