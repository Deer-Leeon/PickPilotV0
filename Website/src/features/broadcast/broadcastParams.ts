"use client";

import { parseAsString, useQueryState, useQueryStates } from "nuqs";
import type { Game, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { selectedBroadcastGame } from "@/lib/research/broadcast/broadcast";

/** The slate date in `?date`, when it is one of the dates; tonight otherwise. */
export function useBroadcastDate(dates: readonly SlateDate[]) {
  const today = defaultSlateDate(dates);
  const [date] = useQueryState("date", parseAsString);
  const selectedDate = date && dates.some((entry) => entry.date === date) ? date : today;
  return { selectedDate, today };
}

/** How Games shows the night: the board with the map in a band, or the map filling the page. */
export type BroadcastView = "board" | "map";

/**
 * The broadcast page's URL state. Today and the first game on that date are
 * the defaults and are left out of the URL.
 *
 *   ?date=2026-11-14   a slate date
 *   ?game=min-por      the matchup in front
 *   ?view=map          the full map; the board is the default and stays out
 */
export function useBroadcastSelection(dates: readonly SlateDate[], slates: Record<string, readonly Game[]>) {
  const { selectedDate, today } = useBroadcastDate(dates);
  const [params, setParams] = useQueryStates({
    date: parseAsString,
    game: parseAsString,
    view: parseAsString,
  });
  const view: BroadcastView = params.view === "map" ? "map" : "board";

  const games = slates[selectedDate] ?? [];
  const foreground = selectedBroadcastGame(games, params.game);
  const firstId = games[0]?.id ?? null;

  const selectDate = (next: string) => {
    const nextGames = slates[next] ?? [];
    const nextFirstId = nextGames[0]?.id ?? null;
    const keepGame = params.game !== null && nextGames.some((game) => game.id === params.game) && params.game !== nextFirstId;
    void setParams({
      date: next === today ? null : next,
      game: keepGame ? params.game : null,
    });
  };

  const selectGame = (gameId: string) => {
    void setParams({ game: gameId === firstId ? null : gameId });
  };

  const setView = (next: BroadcastView) => {
    void setParams({ view: next === "map" ? "map" : null });
  };

  return { selectedDate, games, foregroundId: foreground?.id ?? null, selectDate, selectGame, view, setView };
}
