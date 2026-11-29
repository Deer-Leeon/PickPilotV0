"use client";

import { parseAsString, useQueryStates } from "nuqs";
import type { Game, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { selectedBroadcastGame } from "./broadcast";

/**
 * The broadcast page's URL state. Today and the first game on that date are
 * the defaults and are left out of the URL.
 *
 *   ?date=2026-11-14   a slate date
 *   ?game=min-por      the matchup in front
 */
export function useBroadcastSelection(dates: readonly SlateDate[], slates: Record<string, readonly Game[]>) {
  const today = defaultSlateDate(dates);
  const [params, setParams] = useQueryStates({
    date: parseAsString,
    game: parseAsString,
  });

  const selectedDate = params.date && dates.some((entry) => entry.date === params.date) ? params.date : today;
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

  return { selectedDate, games, foregroundId: foreground?.id ?? null, selectDate, selectGame };
}
