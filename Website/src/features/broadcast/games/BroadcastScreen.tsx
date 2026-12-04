"use client";

import type { Game, GameRosters, League, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { BroadcastView } from "./BroadcastView";
import { selectedBroadcastGame } from "@/lib/research/broadcast/broadcast";
import { useBroadcastSelection } from "../broadcastParams";

interface BroadcastScreenProps {
  league: League;
  dates: readonly SlateDate[];
  /** Games for every date in `dates`, keyed by date. */
  slates: Record<string, Game[]>;
  rosters: Record<string, GameRosters>;
}

const noop = () => {};

/**
 * What the server renders before the URL can be read: today's first game.
 * It is the Suspense fallback, so the built page already shows a matchup.
 */
export function BroadcastFallback({ league, dates, slates, rosters }: BroadcastScreenProps) {
  const today = defaultSlateDate(dates);
  const games = slates[today] ?? [];
  return (
    <BroadcastView
      league={league}
      dates={dates}
      selectedDate={today}
      onSelectDate={noop}
      games={games}
      foregroundId={selectedBroadcastGame(games, null)?.id ?? null}
      onSelectGame={noop}
      view="board"
      onView={noop}
      rosters={rosters}
    />
  );
}

/** The command center, with its date and chosen game kept in the URL. */
export function BroadcastScreen({ league, dates, slates, rosters }: BroadcastScreenProps) {
  const { selectedDate, games, foregroundId, selectDate, selectGame, view, setView } = useBroadcastSelection(dates, slates);
  return (
    <BroadcastView
      league={league}
      dates={dates}
      selectedDate={selectedDate}
      onSelectDate={selectDate}
      games={games}
      foregroundId={foregroundId}
      onSelectGame={selectGame}
      view={view}
      onView={setView}
      rosters={rosters}
    />
  );
}
