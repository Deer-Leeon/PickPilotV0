"use client";

import { parseAsString, useQueryState } from "nuqs";
import type { Game, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { compareRoster, type StudioRosterPlayer } from "./studioPlayer";

/** The studio slate date. Tonight is the default and is left out of the URL. */
export function useStudioDate(dates: readonly SlateDate[]) {
  const today = defaultSlateDate(dates);
  const [date, setDate] = useQueryState("date", parseAsString);
  const selectedDate = date && dates.some((entry) => entry.date === date) ? date : today;
  const selectDate = (next: string) => {
    void setDate(next === today ? null : next);
  };
  return { selectedDate, selectDate, today };
}

/** Date plus the game in front. Tonight and that date's first game are left out of the URL. */
export function useStudioMatchup(dates: readonly SlateDate[], games: readonly Game[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const firstId = night[0]?.id ?? null;
  const gameId = game && night.some((entry) => entry.id === game) ? game : firstId;
  const selectGame = (next: string) => {
    void setGame(next === firstId ? null : next);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
    void setGame(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame };
}

/** Date plus an optional game. All games is the default and is left out of the URL. */
export function useStudioLeaders(dates: readonly SlateDate[], games: readonly Game[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gameId = game && night.some((entry) => entry.id === game) ? game : null;
  const selectGame = (next: string) => {
    void setGame(next ? next : null);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
    void setGame(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame };
}

/** Date, an optional game filter, and the player in front. All games and the first player are left out of the URL. */
export function useStudioPlayers(dates: readonly SlateDate[], games: readonly Game[], roster: readonly StudioRosterPlayer[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString.withOptions({ shallow: false }));
  const [player, setPlayer] = useQueryState("player", parseAsString.withOptions({ shallow: false }));
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gameId = game && night.some((entry) => entry.id === game) ? game : null;
  const pool = roster.filter((entry) => night.some((nightGame) => nightGame.id === entry.gameId) && (!gameId || entry.gameId === gameId));
  const bestId = [...pool].sort(compareRoster)[0]?.id ?? null;
  const playerId = player && pool.some((entry) => entry.id === player) ? player : bestId;
  const selectPlayer = (next: string) => {
    void setPlayer(next === bestId ? null : next);
  };
  const selectGame = (next: string) => {
    void setGame(next ? next : null);
    void setPlayer(null);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
    void setGame(null);
    void setPlayer(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame, playerId, selectPlayer };
}
