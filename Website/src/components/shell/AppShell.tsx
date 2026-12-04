import type { ReactNode } from "react";
import { SportsbooksProvider } from "@/components/media/sportsbooks";
import { PreviewLock } from "@/components/preview/PreviewChrome";
import type { League, NavIndex, Sportsbook } from "@/data/types";
import { BottomNav } from "./BottomNav";
import { NavRail } from "./NavRail";
import { SidePanel } from "./SidePanel";
import { TopBar } from "./TopBar";

interface AppShellProps {
  league: League;
  nav: NavIndex;
  /** The league's sportsbooks, for every book tile on a price. */
  books: readonly Sportsbook[];
  /** What stands out on the current page, shown in the side panel. */
  standOuts: ReactNode;
  children: ReactNode;
}

/**
 * The frame around every page: top bar, navigation, the page itself and the
 * side panel (Stand Outs or the research slip, when opened). The frame
 * fills the screen and never scrolls; each page scrolls inside its own area,
 * so the navigation is always in reach.
 */
export function AppShell({ league, nav, books, standOuts, children }: AppShellProps) {
  return (
    <SportsbooksProvider books={books}>
      {/* `relative` contains the screen-reader-only skip link, and `overflow-clip` (unlike hidden)
          cannot be scrolled by focus or scrollIntoView, so the page never moves past the frame. */}
      <div className="relative flex h-full flex-col overflow-clip bg-canvas">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-fg focus:px-3 focus:py-2 focus:text-label focus:font-semibold focus:text-canvas"
        >
          Skip to content
        </a>

        <TopBar league={league} nav={nav} />

        <div className="flex min-h-0 flex-1">
          <NavRail league={league.id} nav={nav} />
          <PreviewLock>
            <main id="main" className="relative flex min-w-0 flex-1 overflow-hidden">
              {children}
            </main>
            <SidePanel standOuts={standOuts} />
          </PreviewLock>
        </div>

        <BottomNav league={league.id} nav={nav} />
      </div>
    </SportsbooksProvider>
  );
}
