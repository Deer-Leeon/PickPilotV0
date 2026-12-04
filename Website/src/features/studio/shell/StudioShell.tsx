"use client";

import type { ReactNode } from "react";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import { usePanelAttribute } from "@/components/shell/panelStore";
import type { Game, League, SlateDate, Sportsbook } from "@/data/types";
import { StudioHeader } from "./StudioHeader";
import { StudioRail, StudioTabBar } from "./StudioNav";
import { StudioPanel } from "./StudioPanel";

interface StudioShellProps {
  league: League;
  dates: readonly SlateDate[];
  /** Every date's games: the navigation keeps the game in front, and the slip draws team logos from them. */
  games: readonly Game[];
  /** The books behind every price badge. */
  books: readonly Sportsbook[];
  /** The `@standouts` route that mirrors the page. */
  standOuts: ReactNode;
  children: ReactNode;
}

/**
 * Studio's frame, rendered once by the layout so it stays put between pages:
 * header, rail (tab bar on phones), the page, and the side panel. Each page
 * draws its own context bar at the top of its content.
 */
export function StudioShell({ league, dates, games, books, standOuts, children }: StudioShellProps) {
  usePanelAttribute();
  return (
    <SportsbooksProvider books={books}>
      <div className="flex h-full flex-col bg-canvas text-fg">
        <StudioHeader league={league} />
        <div className="flex min-h-0 flex-1">
          <StudioRail league={league.id} dates={dates} games={games} />
          <PreviewLock>
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
          </PreviewLock>
          <StudioPanel games={games} standOuts={standOuts} />
        </div>
        <StudioTabBar league={league.id} dates={dates} games={games} />
      </div>
    </SportsbooksProvider>
  );
}
