"use client";

import { useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import { usePanelAttribute } from "@/components/shell/panelStore";
import { PhoneLookProvider } from "@/components/ui/phoneLook";
import type { Game, League, SlateDate, Sportsbook } from "@/data/types";
import { usePageArrival } from "@/hooks/usePageArrival";
import { usePressFeedback } from "@/hooks/usePressFeedback";
import { useHistoryTraversal } from "@/hooks/useScrollMemory";
import { StudioHeader } from "./StudioHeader";
import { StudioRail, StudioTabBar } from "./StudioNav";
import { StudioPanel } from "./StudioPanel";
import { StudioPendingProvider } from "./StudioPending";

interface StudioShellProps {
  league: League;
  /** Every league, for the phone's league menu. */
  leagues: readonly League[];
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
 * keeps the header and the phone tab bar, and leaves the rail and the docked
 * card off; its slip opens as a sheet. The page
 * and the panel stay as they are until the next ones are ready, so a tab or
 * a game never opens onto a loading screen. Each page draws its own header
 * at the top of its content. On a phone every sheet and menu inside is the
 * bottom sheet with a grab handle, and shared controls get thumb-sized tap
 * areas (`PhoneLookProvider`). A tap answers at once: a pressed fill, the
 * tapped tab lit and, if the next page takes a moment, a line under the top
 * bar (`StudioPendingProvider`). Back returns each page to where it was scrolled.
 */
export function StudioShell({ league, leagues, dates, games, books, standOuts, children }: StudioShellProps) {
  usePanelAttribute();
  usePressFeedback();
  useHistoryTraversal();
  const pathname = usePathname();
  const map = pathname.includes("/studio/map");
  const main = useRef<HTMLElement>(null);
  usePageArrival(main, pathname);
  return (
    <SportsbooksProvider books={books}>
      <StudioPendingProvider>
        <PhoneLookProvider look="studio">
          <div className="flex h-full flex-col bg-canvas text-fg">
            <StudioHeader league={league} leagues={leagues} />
            <div className="flex min-h-0 flex-1">
              {map ? null : <StudioRail league={league.id} dates={dates} games={games} />}
              <PreviewLock>
                <main ref={main} className={map ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "flex min-h-0 min-w-0 flex-1 flex-col"}>
                  {children}
                </main>
              </PreviewLock>
              <StudioPanel games={games} standOuts={standOuts} sheetOnly={map} />
            </div>
            <StudioTabBar league={league.id} dates={dates} games={games} />
          </div>
        </PhoneLookProvider>
      </StudioPendingProvider>
    </SportsbooksProvider>
  );
}
