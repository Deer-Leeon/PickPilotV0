"use client";

import { useRecentStore } from "@/components/shell/recentStore";
import { useHydrated } from "@/hooks/useHydrated";
import { routes } from "@/lib/routes";
import { useBroadcastPalette, withBroadcastPalette } from "./shell/broadcastPalette";

/**
 * Builds Broadcast's links to a matchup. A game the reader has opened before,
 * in Broadcast or Classic, reopens on the section and rotation they left it
 * on; any other game opens on Lineups. Until the page has hydrated the plain
 * link is used, so it matches the server's HTML.
 */
export function useBroadcastMatchupHref(league: string) {
  const hydrated = useHydrated();
  const gameTabs = useRecentStore((state) => state.gameTabs);
  const { palette } = useBroadcastPalette();
  return (gameId: string, date?: string) => {
    const tab = hydrated ? gameTabs[gameId] : undefined;
    const href = tab
      ? routes.broadcastMatchup(league, gameId, date, {
          section: tab.section,
          rotation: new URLSearchParams(tab.search).get("rotation") === "full" ? "full" : "starters",
        })
      : routes.broadcastMatchup(league, gameId, date);
    return withBroadcastPalette(href, palette);
  };
}
