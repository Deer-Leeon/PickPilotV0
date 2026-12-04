import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { Game, GameInjuries, GameLines, GameMatchup, GameRosters, StatWindow } from "@/data/types";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { comparisonStandOuts } from "@/lib/research/standOuts/comparison";
import { injuryStandOuts } from "@/lib/research/standOuts/injuries";
import { lineupStandOuts } from "@/lib/research/standOuts/lineups";
import { lineStandOuts } from "@/lib/research/standOuts/lines";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { WindowStandOuts } from "./WindowStandOuts";
import { classicLinks } from "@/lib/routes";

/**
 * What stands out on each of the four game tabs.
 *
 * Lineups and Team comparison follow the stat window in the URL. The list for
 * every window is worked out here, on the server, so the browser only has to
 * pick one. Until the URL is read, the season list is shown.
 */
function ByWindow({ find }: { find: (window: StatWindow) => StandOut[] }) {
  const byWindow = Object.fromEntries(STAT_WINDOWS.map((window) => [window, find(window)])) as Record<StatWindow, StandOut[]>;
  return (
    <Suspense fallback={<StandOutList items={byWindow.season} />}>
      <WindowStandOuts byWindow={byWindow} />
    </Suspense>
  );
}

interface ComparisonStandOutsProps {
  /** Teams in the league: the worst possible rank. */
  teamCount: number;
  game: Game;
  comparison: GameMatchup["comparison"];
}

export function ComparisonStandOuts({ teamCount, game, comparison }: ComparisonStandOutsProps) {
  return <ByWindow find={(window) => comparisonStandOuts({ game, comparison, window, teamCount })} />;
}

export function LineupsStandOuts({ league, rosters }: { league: string; rosters: GameRosters }) {
  return <ByWindow find={(window) => lineupStandOuts(rosters, window, classicLinks(league))} />;
}

export function LinesStandOuts({ game, lines }: { game: Game; lines: GameLines }) {
  return <StandOutList items={lineStandOuts(game, lines)} />;
}

export function InjuriesStandOuts({ injuries }: { injuries: GameInjuries }) {
  return <StandOutList items={injuryStandOuts(injuries)} />;
}
