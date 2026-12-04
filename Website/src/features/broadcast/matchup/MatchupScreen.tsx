"use client";

import type { Game, GameLines, GameMatchup, League, SlateDate } from "@/data/types";
import { useRememberGameSection } from "@/hooks/useGameTabMemory";
import { locateBroadcastGame } from "@/lib/research/broadcast/broadcast";
import { BROADCAST_MATCHUP_DEFAULTS } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import { useMatchupParams } from "./matchupParams";
import { MatchupView } from "./MatchupView";

interface MatchupScreenProps {
  league: League;
  dates: readonly SlateDate[];
  slates: Record<string, readonly Game[]>;
  matchups: Record<string, GameMatchup>;
  lines: Record<string, GameLines>;
}

const noop = () => {};

/** What the server renders before the URL can be read: today's first game on Lineups. */
export function MatchupFallback({ league, dates, slates, matchups, lines }: MatchupScreenProps) {
  const today = defaultSlateDate(dates);
  const located = locateBroadcastGame(slates, null, today);
  return (
    <MatchupView
      league={league}
      dates={dates}
      games={located?.games ?? []}
      game={located?.game ?? null}
      date={dates.find((entry) => entry.date === located?.date)}
      matchup={located ? (matchups[located.game.id] ?? null) : null}
      lines={located ? (lines[located.game.id] ?? null) : null}
      section={BROADCAST_MATCHUP_DEFAULTS.section}
      rotation={BROADCAST_MATCHUP_DEFAULTS.rotation}
      onSelectGame={noop}
      onSelectDate={noop}
      onSection={noop}
      onRotation={noop}
    />
  );
}

/**
 * The broadcast matchup. The chosen game stays in `?game=`, which also sets
 * the date; today's first game is left out. The section and rotation stay in
 * the URL too, and are remembered for the game so links back reopen them.
 */
export function MatchupScreen({ league, dates, slates, matchups, lines }: MatchupScreenProps) {
  const today = defaultSlateDate(dates);
  const { gameId, section, rotation, setGameId, setSection, setRotation } = useMatchupParams();
  const located = locateBroadcastGame(slates, gameId, today);
  const firstToday = slates[today]?.[0]?.id ?? null;
  const selectGame = (id: string) => setGameId(id === firstToday ? null : id);
  useRememberGameSection(located?.game.id ?? null, section, rotation === "full" ? "?rotation=full" : "");

  return (
    <MatchupView
      league={league}
      dates={dates}
      games={located?.games ?? []}
      game={located?.game ?? null}
      date={dates.find((entry) => entry.date === located?.date)}
      matchup={located ? (matchups[located.game.id] ?? null) : null}
      lines={located ? (lines[located.game.id] ?? null) : null}
      section={section}
      rotation={rotation}
      onSelectGame={selectGame}
      onSelectDate={(next) => {
        const first = slates[next]?.[0]?.id;
        if (first) selectGame(first);
      }}
      onSection={setSection}
      onRotation={setRotation}
    />
  );
}
