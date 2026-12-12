"use client";

import { useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import { usePanelAttribute } from "@/components/shell/panelStore";
import { PhoneLookProvider } from "@/components/ui/phoneLook";
import type { League, ShellGame, SlateDate, Sportsbook } from "@/data/types";
import type { SeasonYear } from "@/lib/season";
import type { ClubRecord } from "@/lib/slateTeams";
import { useStudioSeason } from "../studioParams";
import { usePageArrival } from "@/hooks/usePageArrival";
import { usePressFeedback } from "@/hooks/usePressFeedback";
import { useHistoryTraversal } from "@/hooks/useScrollMemory";
import { StudioHeader } from "./StudioHeader";
import { StudioRail, StudioTabBar } from "./StudioNav";
import { StudioPanel } from "./StudioPanel";
import { StudioGamesProvider } from "./StudioGames";
import { StudioPendingProvider } from "./StudioPending";

export interface StudioSeasonBundle {
  season: SeasonYear;
  dates: readonly SlateDate[];
  /** Every saved game in that season, slimmed to the tip and the two clubs. */
  games: readonly ShellGame[];
  /** Wins and losses from that season's finals. The date menu sorts by these. */
  records: readonly ClubRecord[];
}

interface StudioShellProps {
  league: League;
  /** Every league, for the phone's league menu. */
  leagues: readonly League[];
  /** Both saved seasons. The shell shows the one in the URL. */
  seasons: readonly StudioSeasonBundle[];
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
export function StudioShell({ league, leagues, seasons, books, standOuts, children }: StudioShellProps) {
  usePanelAttribute();
  usePressFeedback();
  useHistoryTraversal();
  const pathname = usePathname();
  const map = pathname.includes("/studio/map");
  const selected = useStudioSeason();
  const current = seasons.find((item) => item.season === selected) ?? seasons[0]!;
  const { dates, games, records } = current;
  const main = useRef<HTMLElement>(null);
  usePageArrival(main, pathname);
  return (
    <SportsbooksProvider books={books}>
      <StudioPendingProvider>
        <PhoneLookProvider look="studio">
          <StudioGamesProvider games={games} records={records}>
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
          </StudioGamesProvider>
        </PhoneLookProvider>
      </StudioPendingProvider>
    </SportsbooksProvider>
  );
}
