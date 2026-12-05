"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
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
 * header, rail (tab bar on phones), the page, and the side panel. The map
 * keeps the header and leaves the rail, the tab bar, and the side card off.
 * The page
 * and the panel stay as they are until the next ones are ready, so a tab or
 * a game never opens onto a loading screen. Each page draws its own context
 * bar at the top of its content.
 */
export function StudioShell({ league, dates, games, books, standOuts, children }: StudioShellProps) {
  usePanelAttribute();
  const map = usePathname().includes("/studio/map");
  return (
    <SportsbooksProvider books={books}>
      <div className="flex h-full flex-col bg-canvas text-fg">
        <StudioHeader league={league} />
        <div className="flex min-h-0 flex-1">
          {map ? null : <StudioRail league={league.id} dates={dates} games={games} />}
          <PreviewLock>
            <main className={map ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "flex min-h-0 min-w-0 flex-1 flex-col"}>{children}</main>
          </PreviewLock>
          {map ? <div hidden>{standOuts}</div> : <StudioPanel games={games} standOuts={standOuts} />}
        </div>
        {map ? null : <StudioTabBar league={league.id} dates={dates} games={games} />}
      </div>
    </SportsbooksProvider>
  );
}
