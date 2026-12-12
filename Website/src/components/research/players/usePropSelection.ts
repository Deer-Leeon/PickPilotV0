"use client";

import { useEffect, useState } from "react";
import { gameOpener, pickBroadcastPlayer, type BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { queueGames, sidePlayers, type RosterSide } from "@/lib/research/broadcast/propQueue";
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
  const rosterGame = (activeGame ? queueGames([activeGame], query, category, sort) : [])[0] ?? null;
  const playerParam = (id: string) => (id === fallback ? null : id);
  // An old link could name a second player. The court uses the lineup, so that value comes off the address.
  useEffect(() => {
    if (params.compare != null) void setParams({ compare: null });
  }, [params.compare, setParams]);

  const selectPlayer = (id: string) => {
    if (id === selectedId) return;
    void setParams({ player: playerParam(id), game: null, stat: null, compare: null });
  };
  const selectGame = (id: string) => {
    const game = games.find((item) => item.id === id);
    if (!game) return;
    setSideState({ gameId: id, side: "both" });
    const gameValue = id === playerGame?.id ? null : id;
    if (game.players.some((player) => player.id === selectedId)) {
      void setParams({ game: gameValue });
      return;
    }
    const first = gameOpener(game) ?? game.players[0]?.id ?? null;
    void setParams({ player: first && first !== fallback ? first : null, game: null, stat: null });
  };
  const visible = sidePlayers(rosterGame, side);
  useStepKeys({
    ids: visible.map((player) => player.id),
    selectedId,
    onSelect: selectPlayer,
  });

  return {
    selected,
    selectedId,
    fallbackId: fallback,
    partner,
    activeGame,
    rosterGame,
    side,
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
      void setParams({ player: playerParam(partner.id), game: null, stat: null, compare: null });
    },
  };
}
