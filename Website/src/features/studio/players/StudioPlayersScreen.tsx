"use client";

import { useEffect } from "react";
import { PropDetail } from "@/components/research/players/PropDetail";
import { PropRoster } from "@/components/research/players/PropRoster";
import { usePropsParams } from "@/components/research/players/propsParams";
import { usePropSelection } from "@/components/research/players/usePropSelection";
import { useSettledPlayer } from "@/components/research/players/useSettledPlayer";
import { useRecentStore } from "@/components/shell/recentStore";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, PlayerResearch, SlateDate } from "@/data/types";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { STUDIO_PRICE_LOOK } from "../shared/OddsButton";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioContextBar } from "../shell/StudioContextBar";

/** Tonight's props, in the broadcast arrangement: the roster beside one player's chart, then his shot zones or game log. */
export function StudioPlayersScreen({
  league,
  dates,
  date,
  today,
  night,
  games,
  research,
  researchFor,
  partnerFor,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  night: readonly Game[];
  games: readonly BroadcastPropGame[];
  research: PlayerResearch | null;
  researchFor: string | null;
  /** The compare partner the loaded board was built for. */
  partnerFor: string | null;
}) {
  const state = usePropsParams();
  const matchupHref = useMatchupHref(league.id);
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
  const activeGame = night.find((game) => game.id === activeGameId);
  const dated = date === today ? undefined : date;
  const zones = tab === "zones";
  const { selected, partner } = pick;
  const settled = useSettledPlayer({
    selected,
    partner,
    research,
    researchFor,
    partnerFor,
    tip: playerGame?.tip ?? null,
  });
  const shown = settled;

  return (
    <div className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto font-sans @3xl:overflow-hidden [&_.font-mono]:font-sans">
      <StudioContextBar
        dates={dates}
        selectedDate={date}
        onSelectDate={pick.selectDate}
        game={{
          night,
          selectedId: activeGameId,
          onSelect: pick.selectGame,
          lead: activeGame ? { label: "Research matchup", href: matchupHref(activeGame, dated, night[0]?.id) } : undefined,
        }}
        player={shown?.player.name ?? selected?.name}
      />
      {!hasPlayers ? (
        <div className="flex flex-1 items-center justify-center bg-inset">
          <EmptyState title="No props posted" description="The roster appears once tonight's rotations are up." />
        </div>
      ) : (
        <div className="flex flex-1 flex-col bg-inset @3xl:min-h-0 @3xl:flex-row">
          <PropRoster
            brief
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
                  compareId: shown?.partner?.id ?? null,
                  onCompare: pick.compareWith,
                }
              : {})}
          />
          <div className="@container min-w-0 flex-1 p-4 @3xl:overflow-y-auto sm:p-5">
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
                onSwap={pick.swap}
                onClearPartner={pick.clearPartner}
              />
            ) : selected ? (
              <PropDetail
                league={league.id}
                player={selected}
                partner={partner}
                tip={playerGame?.tip ?? null}
                research={research}
                researchFor={researchFor}
                state={state}
                look={STUDIO_PRICE_LOOK}
                displayName
                onSwap={pick.swap}
                onClearPartner={pick.clearPartner}
              />
            ) : (
              <EmptyState className="rounded-xl bg-card" title="No player posted" description="The chart appears once a rotation is on tonight's slate." />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
