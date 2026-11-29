"use client";

import { parseAsString, useQueryState } from "nuqs";
import type { Game, GameLines, GameMatchup, League, SlateDate } from "@/data/types";
import { defaultSlateDate } from "@/lib/slateDate";
import { MatchupView } from "./MatchupView";
import { locateBroadcastGame } from "./broadcast";

interface MatchupScreenProps {
  league: League;
  dates: readonly SlateDate[];
  slates: Record<string, readonly Game[]>;
  matchups: Record<string, GameMatchup>;
  lines: Record<string, GameLines>;
}

/** What the server renders before the URL can be read: today's first game. */
export function MatchupFallback({ league, dates, slates, matchups, lines }: MatchupScreenProps) {
  const today = defaultSlateDate(dates);
  const located = locateBroadcastGame(slates, null, today);
  return (
    <MatchupView
      league={league}
      games={located?.games ?? []}
      game={located?.game ?? null}
      date={dates.find((entry) => entry.date === located?.date)}
      matchup={located ? (matchups[located.game.id] ?? null) : null}
      lines={located ? (lines[located.game.id] ?? null) : null}
      onSelectGame={() => {}}
    />
  );
}

/** The broadcast matchup. The chosen game stays in `?game=`; today's first game is left out. */
export function MatchupScreen({ league, dates, slates, matchups, lines }: MatchupScreenProps) {
  const today = defaultSlateDate(dates);
  const [gameId, setGameId] = useQueryState("game", parseAsString);
  const located = locateBroadcastGame(slates, gameId, today);
  const firstToday = slates[today]?.[0]?.id ?? null;

  return (
    <MatchupView
      league={league}
      games={located?.games ?? []}
      game={located?.game ?? null}
      date={dates.find((entry) => entry.date === located?.date)}
      matchup={located ? (matchups[located.game.id] ?? null) : null}
      lines={located ? (lines[located.game.id] ?? null) : null}
      onSelectGame={(id) => {
        void setGameId(id === firstToday ? null : id);
      }}
    />
  );
}
