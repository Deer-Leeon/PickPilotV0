"use client";

import { useRecentStore } from "@/components/shell/recentStore";
import type { Game } from "@/data/types";
import { useHydrated } from "@/hooks/useHydrated";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";

/**
 * Builds Studio's "Research matchup" links. A link to the game last read on
 * Matchup reopens it as the reader left it there: the same samples, stat,
 * rotation and section. Any other game opens fresh. Until the page has
 * hydrated the plain link is used, so it matches the server's HTML.
 */
export function useMatchupHref(league: string) {
  const hydrated = useHydrated();
  const last = useRecentStore((state) => state.lastMatchup);
  const stamp = useStampStudio();
  /** `date` is the URL's date, left out for tonight. The night's first game leaves `game` out too. */
  return (game: Pick<Game, "id" | "date" | "status">, date?: string, firstGameId?: string) => {
    const remembered = hydrated && last && last.gameId === game.id && last.date === game.date ? last : undefined;
    const view = remembered ? { ...remembered, status: game.status } : { status: game.status };
    return stamp(routes.studioMatchup(league, game.id === firstGameId ? undefined : game.id, date, view));
  };
}
