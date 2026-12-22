"use client";

import { useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import { usePanelAttribute } from "@/components/shell/panelStore";
import { PhoneLookProvider } from "@/components/ui/phoneLook";
import type { League, ShellGame, SlateDate, Sportsbook } from "@/data/types";
import type { SearchPlayer } from "@/lib/search/catalog";
import type { SearchTrendNight } from "@/lib/search/trending";
import type { ClubRecord } from "@/lib/slateTeams";
import { usePageArrival } from "@/hooks/usePageArrival";
import { usePressFeedback } from "@/hooks/usePressFeedback";
import { useHistoryTraversal } from "@/hooks/useScrollMemory";
import { HoldSlot } from "./HoldSlot";
import { StudioFinder, StudioFinderButton } from "./StudioFinder";
import { StudioHeader } from "./StudioHeader";
import { StudioRail, StudioTabBar } from "./StudioNav";
import { StudioPanel } from "./StudioPanel";
import { StudioPageSkeleton } from "./StudioSkeletons";
import { StudioGamesProvider } from "./StudioGames";

interface StudioShellProps {
  league: League;
  /** Every league, for the phone's league menu. */
  leagues: readonly League[];
  /** 2026-27 nights. The date menu reads these. */
  dates: readonly SlateDate[];
  /** Every saved 2026-27 game, slimmed to the tip and the two clubs. */
  games: readonly ShellGame[];
  /** Wins and losses from 2026-27 finals. The date menu sorts by these. */
  records: readonly ClubRecord[];
  /** Players the search can open. */
  players: readonly SearchPlayer[];
  /** Trending players for each night, for the empty search. */
  trends: readonly SearchTrendNight[];
  /** The books behind every price badge. */
  books: readonly Sportsbook[];
  /** The `@standouts` route that mirrors the page. */
  standOuts: ReactNode;
  /** The side card's resting list: top performers on Players, standings on Matchup. Matchup still opens on Stand Outs. Empty on every other page. */
  rail: ReactNode;
  /** The mockups page. Null hides the header control. */
  mockupsHref?: string | null;
  children: ReactNode;
}

/**
 * Studio's frame, rendered once by the layout so it stays put between pages:
 * header, rail (tab bar on phones), the page, and the side panel. The map
 * keeps the header and the phone tab bar, and leaves the rail and the docked
 * card off; its slip opens as a sheet. Mockups keeps the rail and leaves the
 * docked card off, so a drawing can use the page width. The page
 * and the panel stay as they are until the next ones are ready, so a tab or
 * a game never opens onto a loading screen. Each page draws its own header
 * at the top of its content. On a phone every sheet and menu inside is the
 * bottom sheet with a grab handle, and shared controls get thumb-sized tap
 * areas (`PhoneLookProvider`). A tap answers at once: a pressed fill, the
 * tapped tab lit and, if the next page takes a moment, a line under the top
 * bar. The line's state sits above this shell, so the shell can stay mounted
 * while the page and the panel wait. Back returns each page to where it was scrolled.
 */
export function StudioShell({ league, leagues, dates, games, records, players, trends, books, standOuts, rail, mockupsHref = null, children }: StudioShellProps) {
  usePanelAttribute();
  usePressFeedback();
  useHistoryTraversal();
  const pathname = usePathname();
  const map = pathname.includes("/studio/map");
  const mockups = pathname.includes("/studio/mockups");
  const main = useRef<HTMLElement>(null);
  usePageArrival(main, pathname);
  return (
    <SportsbooksProvider books={books}>
      <PhoneLookProvider look="studio">
        <StudioGamesProvider games={games} records={records}>
          <div className="flex h-full flex-col bg-canvas text-fg">
            <StudioHeader
              league={league}
              leagues={leagues}
              search={<StudioFinderButton pinned={mockups} leagueId={league.id} players={players} games={games} records={records} dates={dates} trends={trends} />}
              mockupsHref={mockupsHref}
            />
            <div className="relative flex min-h-0 flex-1">
              {map ? null : <StudioRail league={league.id} dates={dates} games={games} />}
              <PreviewLock>
                <main ref={main} className={map ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "flex min-h-0 min-w-0 flex-1 flex-col"}>
                  <HoldSlot fallback={<StudioPageSkeleton />}>{children}</HoldSlot>
                </main>
              </PreviewLock>
              {map ? (
                <div className="pointer-events-none absolute top-3 right-3 z-30 hidden w-80 xl:block">
                  <div className="pointer-events-auto">
                    <StudioFinder leagueId={league.id} players={players} games={games} records={records} dates={dates} trends={trends} />
                  </div>
                </div>
              ) : null}
              <StudioPanel leagueId={league.id} players={players} games={games} records={records} dates={dates} trends={trends} standOuts={<HoldSlot>{standOuts}</HoldSlot>} rail={rail ? <HoldSlot>{rail}</HoldSlot> : null} sheetOnly={map || mockups} />
            </div>
            <StudioTabBar league={league.id} dates={dates} games={games} />
          </div>
        </StudioGamesProvider>
      </PhoneLookProvider>
    </SportsbooksProvider>
  );
}
