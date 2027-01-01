"use client";

import { useEffect, useMemo } from "react";
import type { StatId } from "@/data/types";
import { gameOpener, pickBroadcastPlayer, type BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { BOARD_NIGHT_PATCH, BOARD_RETURN_PATCH, boardRowPatch, type BoardFilters, type BoardPatch } from "@/lib/research/broadcast/boardFilters";
import type { BoardSample } from "@/lib/research/broadcast/boardSample";
import { columnState, followPatch, playerGameId, statPatch, type ColumnPatch } from "@/lib/research/broadcast/playersColumn";
import type { BoardStat } from "@/lib/research/broadcast/playerBoard";
import type { PropWindow } from "@/lib/research/propWindows";
import type { PropsParams } from "./propsParams";

type Patch = Omit<BoardPatch, "game" | "only" | "cat"> & Partial<ColumnPatch> & { line?: null; player?: string | null; cat?: string | null; stat?: StatId | null; compare?: null; window?: PropWindow | null; filters?: string | null; q?: null };

/**
 * Who is chosen on the props page and the moves between players. The stat
 * carries over to the next player, and his game expands in the column. The
 * board's filters stay in the address while a player is open.
 */
export function usePropSelection(
  games: readonly BroadcastPropGame[],
  today: string,
  { params, setParams }: PropsParams,
  /** The stat in use, those on offer, and the board's filters. */
  { stat, offered, filters }: { stat: BoardStat; offered: readonly BoardStat[]; filters: BoardFilters },
) {
  const players = games.flatMap((game) => game.players);
  const { fallback, playerId: selectedId, partnerId } = pickBroadcastPlayer(games, params);
  const selected = players.find((player) => player.id === selectedId) ?? null;
  const partner = players.find((player) => player.id === partnerId) ?? null;
  const ownGameId = playerGameId(games, params.player);
  const playerGame = games.find((game) => game.id === ownGameId) ?? null;
  const { player, game, only } = params;
  const view = useMemo(() => columnState({ player, game, only }, games), [player, game, only, games]);
  // An old link could name a second player. The court uses the lineup, so that value comes off the address.
  useEffect(() => {
    if (params.compare != null) void setParams({ compare: null });
  }, [params.compare, setParams]);

  /** The address change that opens a player on this night. */
  const featuredOf = (id: string) => players.find((player) => player.id === id)?.prop?.stat ?? null;
  /** Opens a board row on its stat and sample. */
  const rowPatch = (id: string, on: StatId, sample: BoardSample): Patch => ({ player: id, ...boardRowPatch(filters, on, sample, featuredOf(id)) });
  const playerPatch = (id: string, on: StatId = stat): Patch => {
    if (player == null) return rowPatch(id, on, filters.sample);
    const follow = followPatch(playerGameId(games, id), view);
    return { player: id, ...follow, ...statPatch(on, offered, featuredOf(id)) };
  };
  const selectPlayer = (id: string) => {
    if (params.player === id) {
      if (params.game != null && view.gameId !== ownGameId) void setParams(followPatch(ownGameId, view));
      return;
    }
    void setParams({ ...playerPatch(id), compare: null });
  };
  /** The address change that opens another game's first player. His own game only brings the column back to it. */
  const gamePatch = (id: string): Patch => {
    const game = games.find((item) => item.id === id);
    if (!game) return {};
    if (id === ownGameId) return followPatch(id, view);
    const opener = gameOpener(game) ?? game.players[0]?.id;
    return opener ? playerPatch(opener) : {};
  };
  const boardPatch = (): Patch => ({ ...BOARD_RETURN_PATCH });

  return {
    selected,
    selectedId,
    fallbackId: fallback,
    partner,
    /** The open player's own game. */
    playerGame,
    view,
    selectPlayer,
    playerPatch,
    rowPatch,
    openRow: (id: string, on: StatId, sample: BoardSample) => void setParams({ ...rowPatch(id, on, sample), compare: null }),
    gamePatch,
    selectDate: (next: string) =>
      void setParams({ date: next === today ? null : next, ...boardPatch(), ...BOARD_NIGHT_PATCH, compare: null }),
    /** Puts the player across from him in front. His own matchup then faces this one. */
    swapPatch: partner ? playerPatch(partner.id) : {},
    boardPatch,
    /** Clears the player and keeps the date and the board's filters. */
    showBoard: () => void setParams({ ...boardPatch(), compare: null }),
  };
}

export type PropSelection = ReturnType<typeof usePropSelection>;
