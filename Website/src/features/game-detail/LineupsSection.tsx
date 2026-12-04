"use client";

import { useQueryStates } from "nuqs";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, GameMatchup, StatWindow } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { ROTATION_OPTIONS, type Rotation } from "@/lib/routes";
import { GameTabToolbar } from "./GameTabToolbar";
import { gameParsers } from "./gameParams";
import { RotationTable } from "./RotationTable";
import { StartingLineups } from "./StartingLineups";
import { WindowControl } from "./WindowControl";

const lineupsParsers = { window: gameParsers.window, rotation: gameParsers.rotation };

interface LineupsSectionProps {
  league: string;
  game: Game;
  matchup: GameMatchup;
}

interface LineupsViewProps extends LineupsSectionProps {
  window: StatWindow;
  rotation: Rotation;
  onWindowChange: (window: StatWindow) => void;
  onRotationChange: (rotation: Rotation) => void;
}

function LineupsView({ league, game, matchup, window, rotation, onWindowChange, onRotationChange }: LineupsViewProps) {
  const { rosters } = matchup;
  return (
    <>
      <GameTabToolbar>
        <SegmentedControl label="Players" options={ROTATION_OPTIONS} value={rotation} onChange={onRotationChange} font="sans" />
        <WindowControl value={window} onChange={onWindowChange} />
      </GameTabToolbar>
      <StartingLineups league={league} rosters={rosters} window={window} spotlightPlayerId={matchup.spotlightPlayer?.id ?? null} />
      {/* Side by side only once the page column has room for both tables in full; below that they stack. */}
      <div className="grid grid-cols-1 gap-4 lg:gap-5 @6xl:grid-cols-2">
        <RotationTable league={league} roster={rosters.away} matchup={`@ ${game.home.team.abbr}`} window={window} rotation={rotation} />
        <RotationTable league={league} roster={rosters.home} matchup={`vs ${game.away.team.abbr}`} window={window} rotation={rotation} />
      </div>
    </>
  );
}

const noop = () => {};

/** Server-rendered default: the starters over the season. Suspense fallback for LineupsSection. */
export function LineupsSectionFallback(props: LineupsSectionProps) {
  return <LineupsView {...props} window="season" rotation="starters" onWindowChange={noop} onRotationChange={noop} />;
}

/**
 * The Lineups tab: both starting fives, then each team's rotation with its
 * props. The stat window and Starters / Full rotation are kept in the URL.
 */
export function LineupsSection(props: LineupsSectionProps) {
  const [params, setParams] = useQueryStates(lineupsParsers);
  const { rosters } = props.matchup;

  // A bench player is only listed in the full rotation, so a stand-out about one opens it first.
  useLocateStandOut((targets, event) => {
    if (params.rotation === "full") return;
    const bench = [...rosters.away.bench, ...rosters.home.bench].map(({ player }) => standOutTargets.player(player.id));
    if (!bench.includes(targets[0] ?? "")) return;
    event.preventDefault();
    void setParams({ rotation: "full" });
  });

  return (
    <LineupsView
      {...props}
      window={params.window}
      rotation={params.rotation}
      onWindowChange={(window) => void setParams({ window })}
      onRotationChange={(rotation) => void setParams({ rotation })}
    />
  );
}
