"use client";

import type { ReactNode } from "react";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import { usePanelAttribute } from "@/components/shell/panelStore";
import type { Game, League, SlateDate, Sportsbook } from "@/data/types";
import { BroadcastHeader } from "./BroadcastHeader";
import { BroadcastRail, BroadcastTabBar } from "./BroadcastNav";
import { BroadcastPanel } from "./BroadcastPanel";

interface BroadcastShellProps {
  league: League;
  dates: readonly SlateDate[];
  /** Every date's games: the navigation keeps the date and game in view from them. */
  games: readonly Game[];
  /** The books behind every price badge. */
  books: readonly Sportsbook[];
  /** The `@standouts` route that mirrors the page. */
  standOuts: ReactNode;
  children: ReactNode;
}

/**
 * Broadcast's frame, rendered once by the layout so it stays put between
 * pages: header, rail (tab bar on phones), the page, and the side panel. Each
 * page draws its own context bar at the top of its content. The page is a
 * container, so its layouts follow the room the docked panel leaves them.
 */
export function BroadcastShell({ league, dates, games, books, standOuts, children }: BroadcastShellProps) {
  usePanelAttribute();
  return (
    <SportsbooksProvider books={books}>
      <div className="flex h-full flex-col bg-canvas text-fg">
        <BroadcastHeader league={league} />
        <div className="flex min-h-0 flex-1">
          <BroadcastRail league={league.id} dates={dates} games={games} />
          <PreviewLock>
            <main className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</main>
          </PreviewLock>
          <BroadcastPanel standOuts={standOuts} />
        </div>
        <BroadcastTabBar league={league.id} dates={dates} games={games} />
      </div>
    </SportsbooksProvider>
  );
}
