"use client";

import { useRecentStore } from "@/components/shell/recentStore";
import { routes } from "@/lib/routes";
import { useHydrated } from "./useHydrated";

/**
 * Builds Classic's "Research matchup" links. A game the reader has opened
 * before reopens on the tab they left it on, with the same choices; any other
 * game opens on Lineups. Until the page has hydrated the plain link is used, so
 * it matches the server's HTML.
 */
export function useGameHref(league: string) {
  const hydrated = useHydrated();
  const gameTabs = useRecentStore((state) => state.gameTabs);
  return (gameId: string) => {
    const tab = hydrated ? gameTabs[gameId] : undefined;
    // The saved query was read from that tab's own URL.
    return tab ? `${routes.game(league, gameId, tab.section)}${tab.search}` : routes.game(league, gameId, "lineups");
  };
}
