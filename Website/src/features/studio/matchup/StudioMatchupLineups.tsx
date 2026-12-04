"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, StatWindow } from "@/data/types";
import type { EdgeStat } from "@/lib/research/studio/scoringEdge";
import { ROTATION_OPTIONS, type Rotation } from "@/lib/routes";
import { MatchupSection } from "./MatchupSection";
import { STAT_OPTIONS } from "./matchupOptions";
import { PositionalDuelMatrix } from "./PositionalDuelMatrix";
import { StudioBenchRotation } from "./StudioBenchRotation";
import type { StudioMatchupBundle } from "./studioDuel";

/** The five positional duels on the stat in use, with both benches under them in the full rotation. */
export function StudioMatchupLineups({
  league,
  game,
  bundle,
  date,
  sample,
  stat,
  rotation,
  onStat,
  onRotation,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  date?: string;
  sample: StatWindow;
  stat: EdgeStat;
  rotation: Rotation;
  onStat: (stat: EdgeStat) => void;
  onRotation: (rotation: Rotation) => void;
}) {
  return (
    <MatchupSection
      section="lineups"
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl label="Stat" options={STAT_OPTIONS} value={stat} onChange={onStat} font="sans" />
          <SegmentedControl label="Players" options={ROTATION_OPTIONS} value={rotation} onChange={onRotation} font="sans" />
        </div>
      }
    >
      <PositionalDuelMatrix
        league={league}
        game={game}
        date={date}
        stat={stat}
        sample={sample}
        awayStarters={bundle.awayStarters}
        homeStarters={bundle.homeStarters}
      />
      {rotation === "full" ? <StudioBenchRotation league={league} game={game} sample={sample} away={bundle.awayBench} home={bundle.homeBench} /> : null}
    </MatchupSection>
  );
}
