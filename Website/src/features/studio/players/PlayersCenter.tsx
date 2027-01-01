"use client";

import { useMemo } from "react";
import { PropDetail } from "@/components/research/players/PropDetail";
import type { PropsParams } from "@/components/research/players/propsParams";
import type { usePropSelection } from "@/components/research/players/usePropSelection";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, PlayerResearch } from "@/data/types";
import { DataAge } from "../shared/DataAge";
import { STUDIO_TINTED_PRICE_LOOK } from "../shared/OddsButton";
import { PlayerBoard } from "./board/PlayerBoard";
import type { BoardModel } from "./board/useBoard";
import { ColumnSheet } from "./column/ColumnSheet";
import { PlayerGameBar } from "./PlayerGameBar";
import { PlayersPendingChart } from "./PlayersPending";
import type { PendingPlayer } from "./pendingPlayer";
import type { usePlayersColumn } from "./usePlayersColumn";

export interface PlayersCenterProps {
  leagueId: string;
  date: string;
  today: string;
  games: readonly Game[];
  state: PropsParams;
  pick: ReturnType<typeof usePropSelection>;
  nav: ReturnType<typeof usePlayersColumn>;
  table: BoardModel;
  /** The player the address names. Null shows the board. */
  namedId: string | null;
  chartWaiting: boolean;
  waiting: PendingPlayer | null;
  research: PlayerResearch | null;
}

/** The board, or the named player's chart beside the column. */
export function PlayersCenter(props: PlayersCenterProps) {
  return props.namedId == null ? <BoardCenter {...props} /> : <ChartCenter {...props} />;
}

function BoardCenter({ games, table, nav }: PlayersCenterProps) {
  const { shown } = table.list;
  const priced = useMemo(() => {
    const ids = new Set(shown.flatMap((row) => (row.line !== null && (row.overPrice !== null || row.book) ? [row.gameId] : [])));
    return games.filter((game) => ids.has(game.id));
  }, [shown, games]);
  return <PlayerBoard board={table} column={nav.column} age={<DataAge kind="props" subject="Props" games={priced} className="px-3 pb-1" />} />;
}

function ChartCenter({ leagueId, date, today, games, state, pick, nav, namedId, chartWaiting, waiting, research }: PlayersCenterProps) {
  if (chartWaiting) return <PlayersPendingChart player={waiting} />;
  const { selected, playerGame } = pick;
  if (!playerGame || !selected) {
    return (
      <div className="flex flex-1 flex-col items-start gap-4 p-4 sm:p-5">
        {waiting ? <h2 className="font-display text-title font-bold tracking-tight break-words text-fg">{waiting.name}</h2> : null}
        <EmptyState
          className="w-full rounded-xl bg-card"
          title="No player posted"
          description={date === today ? "The chart appears once a rotation is on tonight's slate." : "The chart appears once a rotation is on this night's slate."}
        />
      </div>
    );
  }
  return (
    <div className="@container p-4 sm:p-5">
      <DataAge kind="props" subject="Props" games={selected.prop ? games.filter((game) => game.id === playerGame.id) : []} className="mb-2" />
      <PropDetail
        league={leagueId}
        player={selected}
        partner={pick.partner}
        tip={playerGame.tip ?? null}
        research={research}
        researchFor={research?.player.id ?? namedId}
        state={state}
        look={STUDIO_TINTED_PRICE_LOOK}
        displayName
        changePlayer={<ColumnSheet column={nav.column} />}
        hideMatchup
        game={nav.ownGame ? <PlayerGameBar game={nav.ownGame} {...nav.gameMenu} /> : null}
        expected={playerGame.lineup === "projected"}
        onStat={nav.column.setStat}
        statHref={nav.column.statHref}
        offered={nav.column.stats}
        onSwap={nav.swap}
        swapHref={nav.swapHref}
      />
    </div>
  );
}
