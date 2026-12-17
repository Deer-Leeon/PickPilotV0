"use client";

import { useEffect, useState } from "react";
import { gameOpener, pickBroadcastPlayer, type BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { matchesQueue, queueGames, sidePlayers, type RosterSide } from "@/lib/research/broadcast/propQueue";
import { useStepKeys } from "@/hooks/useStepKeys";
import type { PropsParams } from "./propsParams";

/**
 * Who is chosen on the props page, which game and side the roster shows, and
 * the moves between them. Another player opens on his own default market, so
 * a change of player or date clears the charted stat.
 */
export function usePropSelection(games: readonly BroadcastPropGame[], today: string, { params, setParams, query, category, sort }: PropsParams) {
  const players = games.flatMap((game) => game.players);
  const { fallback, playerId: selectedId, partnerId } = pickBroadcastPlayer(games, params);
  const selected = players.find((player) => player.id === selectedId) ?? null;
  const partner = players.find((player) => player.id === partnerId) ?? null;
  const playerGame = games.find((game) => game.players.some((player) => player.id === selectedId)) ?? games[0] ?? null;
  const activeGame = (params.game ? games.find((game) => game.id === params.game) : null) ?? playerGame;
  const [sideState, setSideState] = useState<{ gameId: string; side: RosterSide }>({ gameId: "", side: "both" });
  const side = sideState.gameId === activeGame?.id ? sideState.side : "both";
  // The roster draws every name that matches the search. The team, the stat and the sort are radios, so they can change the list before this handler runs.
  const rosterGame = activeGame
    ? { ...activeGame, players: activeGame.players.filter((player) => matchesQueue(player, query, "ALL")) }
    : null;
  // An old link could name a second player. The court uses the lineup, so that value comes off the address.
  useEffect(() => {
    if (params.compare != null) void setParams({ compare: null });
  }, [params.compare, setParams]);

  const selectPlayer = (id: string) => {
    if (params.player === id) return;
    void setParams({ player: id, game: null, stat: null, compare: null });
  };
  const selectGame = (id: string) => {
    const game = games.find((item) => item.id === id);
    if (!game) return;
    setSideState({ gameId: id, side: "both" });
    const gameValue = id === playerGame?.id ? null : id;
    if (params.player && game.players.some((player) => player.id === selectedId)) {
      void setParams({ game: gameValue });
      return;
    }
    const first = gameOpener(game) ?? game.players[0]?.id ?? null;
    void setParams({ player: first, game: null, stat: null });
  };
  const visible = sidePlayers((rosterGame ? queueGames([rosterGame], "", category, sort) : [])[0] ?? null, side);
  useStepKeys({
    ids: visible.map((player) => player.id),
    selectedId,
    onSelect: selectPlayer,
    enabled: params.player != null,
  });

  return {
    selected,
    selectedId,
    fallbackId: fallback,
    partner,
    activeGame,
    rosterGame,
    side,
    selectPlayer,
    selectGame,
    selectDate: (next: string) => void setParams({ date: next === today ? null : next, player: null, compare: null, stat: null }),
    setSide: (next: RosterSide) => setSideState({ gameId: activeGame?.id ?? "", side: next }),
    /** Picks a player in the roster and shows their side. */
    chooseFromRoster: (id: string) => {
      const player = players.find((item) => item.id === id);
      const game = games.find((item) => item.players.some((entry) => entry.id === id));
      if (player && game) setSideState({ gameId: game.id, side: player.teamAbbr === game.homeAbbr ? "home" : "away" });
      selectPlayer(id);
    },
    /** Puts the player across from him in front. His own matchup then faces this one. */
    swap: () => {
      if (!partner) return;
      void setParams({ player: partner.id, game: null, stat: null, compare: null });
    },
    /** Clears the player and keeps the date, which is the board. */
    showBoard: () => void setParams({ player: null, game: null, stat: null, compare: null }),
  };
}
