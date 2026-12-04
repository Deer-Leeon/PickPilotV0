"use client";

import { useQueryStates } from "nuqs";
import type { Game, GameMatchup, StatWindow } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { teamStatOffense } from "@/lib/research/standOuts/targets";
import { ComparisonBarsCard } from "./ComparisonBarsCard";
import { ComparisonRadarCard } from "./ComparisonRadarCard";
import { GameTabToolbar } from "./GameTabToolbar";
import { gameParsers, type OffenseSide } from "./gameParams";
import { WindowControl } from "./WindowControl";

const comparisonParsers = { window: gameParsers.window, dir: gameParsers.dir };

interface ComparisonSectionProps {
  game: Game;
  comparison: GameMatchup["comparison"];
}

interface ComparisonViewProps extends ComparisonSectionProps {
  window: StatWindow;
  offense: OffenseSide;
  onWindowChange: (window: StatWindow) => void;
  onOffenseChange: (side: OffenseSide) => void;
}

function ComparisonView({ game, comparison, window, offense, onWindowChange, onOffenseChange }: ComparisonViewProps) {
  const teams = { away: game.away.team, home: game.home.team, awayProfile: comparison.away[window], homeProfile: comparison.home[window] };
  return (
    <>
      <GameTabToolbar>
        <p className="text-label text-fg-muted">Green indicates statistical advantage · Red indicates disadvantage</p>
        <WindowControl value={window} onChange={onWindowChange} />
      </GameTabToolbar>
      {/* Side by side once the page column has room for the radar and the bars' labels; below that they stack. */}
      <div className="grid grid-cols-1 gap-4 lg:gap-5 @3xl:grid-cols-2">
        <ComparisonRadarCard {...teams} />
        <ComparisonBarsCard {...teams} offense={offense} onOffenseChange={onOffenseChange} />
      </div>
    </>
  );
}

const noop = () => {};

/** Server-rendered default: the season, away offense. Suspense fallback for ComparisonSection. */
export function ComparisonSectionFallback(props: ComparisonSectionProps) {
  return <ComparisonView {...props} window="season" offense="away" onWindowChange={noop} onOffenseChange={noop} />;
}

/** The Team comparison tab: the radar and the stat bars, with the window and the offense kept in the URL. */
export function ComparisonSection(props: ComparisonSectionProps) {
  const [params, setParams] = useQueryStates(comparisonParsers);

  // A team stat is drawn in the stat bars only for the offense on screen. Show that offense, then the frame can find the row.
  useLocateStandOut((targets, event) => {
    const offense = targets.map(teamStatOffense).find((side) => side !== null);
    if (!offense || params.dir === offense) return;
    event.preventDefault();
    void setParams({ dir: offense });
  });

  return (
    <ComparisonView
      {...props}
      window={params.window}
      offense={params.dir}
      onWindowChange={(window) => void setParams({ window })}
      onOffenseChange={(dir) => void setParams({ dir })}
    />
  );
}
