"use client";

import { useGameHref } from "@/hooks/useGameHref";
import { ResearchMatchupLink } from "./ResearchMatchupLink";

/** Classic's way into a game: the Research matchup pill, opening Lineups, or the tab the reader last left that game on. */
export function RememberedMatchupLink({ league, gameId, compact }: { league: string; gameId: string; compact?: boolean }) {
  const gameHref = useGameHref(league);
  return <ResearchMatchupLink href={gameHref(gameId)} compact={compact} />;
}
