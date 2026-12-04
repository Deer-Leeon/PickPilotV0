import { Suspense } from "react";
import { PreviewWordmark } from "@/components/preview/PreviewChrome";
import type { League, NavIndex } from "@/data/types";
import { routes } from "@/lib/routes";
import { Breadcrumb } from "./Breadcrumb";
import { ClassicColorsSwitch } from "./ClassicColorsSwitch";
import { HeaderCluster } from "./HeaderCluster";

interface TopBarProps {
  league: League;
  nav: NavIndex;
}

/** Brand, active league, breadcrumb, then Colors, Styles, and the Stand Outs and slip buttons. */
export function TopBar({ league, nav }: TopBarProps) {
  return (
    <header className="relative z-50 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-inset px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <PreviewWordmark href={routes.games(league.id)} className="text-fg" />
        <span className="flex shrink-0 select-none items-center gap-1.5 rounded-full bg-highlight px-3 py-1 text-label font-semibold text-highlight-fg shadow-sm">
          <span aria-hidden="true">{league.emoji}</span>
          <span>{league.name}</span>
        </span>
        <div className="hidden min-w-0 xl:block">
          <Suspense fallback={null}>
            <Breadcrumb league={league.id} leagueName={league.name} nav={nav} />
          </Suspense>
        </div>
      </div>

      <HeaderCluster tone="classic" beforeStandOuts={<ClassicColorsSwitch />} />
    </header>
  );
}
