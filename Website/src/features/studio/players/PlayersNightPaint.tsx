"use client";

import type { ComponentProps, ReactNode, RefObject } from "react";
import { PropDetail } from "@/components/research/players/PropDetail";
import { PropRoster } from "@/components/research/players/PropRoster";
import type { PropsParams } from "@/components/research/players/propsParams";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, PlayerResearch, SlateDate } from "@/data/types";
import type { BroadcastPropGame, BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import type { PropCategory, PropSort } from "@/lib/research/broadcast/propQueue";
import { routes } from "@/lib/routes";
import { DataAge } from "../shared/DataAge";
import { STUDIO_PRICE_LOOK } from "../shared/OddsButton";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { PlayerBoard } from "./PlayerBoard";
import { PlayersPendingChart } from "./PlayersPending";
import type { PendingPlayer } from "./pendingPlayer";

/** The night already in hand: the board, or one player's roster and chart. */
export function PlayersNightPaint({
  leagueId,
  dates,
  date,
  today,
  rows,
  board,
  games,
  page,
  detail,
  onSelectDate,
  game,
  playerName,
  onAllPlayers,
  allPlayersHref,
  onBoard,
  hasPlayers,
  query,
  category,
  sort,
  onQuery,
  onCategory,
  onSort,
  onSelectPlayer,
  onWarmPlayer,
  chartWaiting,
  waiting,
  namedOnNight,
  selected,
  partner,
  roster,
  changePlayer,
  research,
  namedId,
  state,
  nextGame,
  expected,
  onSwap,
}: {
  leagueId: string;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  rows: readonly BoardRow[];
  board: readonly BroadcastPropGame[];
  games: readonly Game[];
  page: RefObject<HTMLDivElement | null>;
  detail: RefObject<HTMLDivElement | null>;
  onSelectDate: (date: string) => void;
  game:
    | {
        night: readonly Game[];
        selectedId: string | null;
        onSelect: (id: string) => void;
        hrefFor: (id: string) => string;
        lead?: { label: string; href: string };
        wideOnly: true;
      }
    | undefined;
  playerName: string | null;
  onAllPlayers: (() => void) | undefined;
  allPlayersHref: string | undefined;
  onBoard: boolean;
  hasPlayers: boolean;
  query: string;
  category: PropCategory;
  sort: PropSort;
  onQuery: (value: string) => void;
  onCategory: (value: PropCategory) => void;
  onSort: (value: PropSort) => void;
  onSelectPlayer: (id: string) => void;
  onWarmPlayer: (id: string) => void;
  chartWaiting: boolean;
  waiting: PendingPlayer | null;
  namedOnNight: boolean;
  selected: BroadcastPropPlayer | null;
  partner: BroadcastPropPlayer | null;
  roster: ComponentProps<typeof PropRoster>;
  changePlayer: ReactNode;
  research: PlayerResearch | null;
  namedId: string | null;
  state: PropsParams;
  nextGame: ReactNode;
  expected: boolean;
  onSwap: () => void;
}) {
  const dated = date === today ? undefined : date;
  const playerGame = board.find((item) => item.players.some((entry) => entry.id === selected?.id)) ?? null;
  return (
    <div className="@container/page flex min-h-0 min-w-0 flex-1 flex-col font-sans [&_.font-mono]:font-sans">
      <StudioPageHeader
        dates={dates}
        selectedDate={date}
        onSelectDate={onSelectDate}
        game={game}
        player={playerName}
        playerFrom="lg"
        onAllPlayers={onAllPlayers}
        allPlayersHref={allPlayersHref}
      />
      {/* On a phone the page scrolls as one under the header; from @3xl the roster and the chart scroll on their own. */}
      <div ref={page} data-page-scroller className={onBoard ? "flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset" : "flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset @3xl:overflow-hidden"}>
        {!hasPlayers ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="No props posted"
              description={date === today ? "The roster appears once tonight's rotations are up." : "The roster appears once this night's rotations are up."}
            />
          </div>
        ) : onBoard ? (
          <PlayerBoard
            rows={rows}
            age={<DataAge kind="props" subject="Props" games={games.filter((entry) => rows.some((row) => row.gameId === entry.id && row.overPrice !== null))} className="px-3 pb-1" />}
            query={query}
            category={category}
            sort={sort}
            onQuery={onQuery}
            onCategory={onCategory}
            onSort={onSort}
            onSelect={onSelectPlayer}
            onWarm={onWarmPlayer}
            hrefFor={(id) => routes.studioPlayers(leagueId, id, dated)}
          />
        ) : chartWaiting ? (
          <PlayersPendingChart player={waiting} />
        ) : !namedOnNight ? (
          <div className="flex flex-1 flex-col items-start gap-4 p-4 sm:p-5">
            {waiting ? <h2 className="font-display text-title font-bold tracking-tight break-words text-fg">{waiting.name}</h2> : null}
            <EmptyState
              className="w-full rounded-xl bg-card"
              title="No player posted"
              description={date === today ? "The chart appears once a rotation is on tonight's slate." : "The chart appears once a rotation is on this night's slate."}
            />
          </div>
        ) : selected ? (
          <div className="flex flex-1 flex-col @3xl:min-h-0 @3xl:flex-row">
            <PropRoster {...roster} />
            <div ref={detail} data-page-scroller className="@container min-w-0 flex-1 p-4 @3xl:overflow-y-auto sm:p-5">
              <DataAge kind="props" subject="Props" games={selected.prop ? games.filter((entry) => entry.id === playerGame?.id) : []} className="mb-2" />
              <PropDetail
                league={leagueId}
                player={selected}
                partner={partner}
                tip={playerGame?.tip ?? null}
                research={research}
                researchFor={research?.player.id ?? namedId}
                state={state}
                look={STUDIO_PRICE_LOOK}
                displayName
                changePlayer={changePlayer}
                hideMatchup={!!game}
                game={nextGame}
                expected={expected}
                onSwap={onSwap}
              />
            </div>
          </div>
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
  );
}
