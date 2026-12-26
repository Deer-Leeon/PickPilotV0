"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, MatchupSample } from "@/data/types";
import { DIST_OPTIONS, type DistStat } from "@/lib/research/studio/collegeDist";
import type { CollegeMatchupResearch } from "@/lib/research/studio/collegeMatchup";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import { BenchMock } from "../mockups/widgets/BenchMock";
import { CollegeLineupsMock } from "../mockups/widgets/CollegeLineupsMock";
import { GameMock } from "../mockups/widgets/GameMock";
import { ScoringShareMock } from "../mockups/widgets/ScoringShareMock";
import { SplitsMock } from "../mockups/widgets/SplitsMock";
import { Top25Mock } from "../mockups/widgets/Top25Mock";
import { MatchupSection } from "./MatchupSection";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupShortcuts } from "./StudioMatchupShortcuts";
import type { StudioMatchupBundle } from "./studioDuel";
import type { MatchupForm } from "@/lib/research/studio/matchupForm";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { MatchupParent, StudioMatchupSection } from "@/lib/routes";
import { useStudioMatchupReplay } from "../studioParams";

const BLANK_PLAYER: MockupCastPlayer = {
  id: "",
  name: "",
  teamAbbr: "",
  teamName: "",
  headshotKey: null,
  mates: [],
};

function asDist(stat: string): DistStat {
  return DIST_OPTIONS.some((option) => option.value === stat) ? (stat as DistStat) : "pts";
}

/** College Matchup: Pre-game research, or the Game card on a final. */
export function StudioCollegeMatchup({
  league,
  game,
  bundle,
  form,
  research,
  dist,
  onDist,
  sample,
  seasonLabel,
  onSample,
  parent,
  active,
  onJump,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  form: MatchupForm;
  research: CollegeMatchupResearch;
  dist: string;
  onDist: (stat: DistStat) => void;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
  parent: MatchupParent;
  active: StudioMatchupSection;
  onJump: (section: StudioMatchupSection) => void;
}) {
  const replay = useStudioMatchupReplay();
  const shown = asDist(dist);
  if (parent !== "pre") {
    return game.status === "final" ? (
      <MatchupSection section="game">
        <GameMock
          row={research.live ?? undefined}
          halves={research.halves}
          headshotKey={null}
          state={{
            play: replay.play,
            shots: replay.shots,
            result: replay.result,
            boxOther: replay.boxOther,
            onPlay: replay.setPlay,
            onShots: replay.setShots,
            onResult: replay.setResult,
            onBoxOther: replay.setBoxOther,
          }}
        />
      </MatchupSection>
    ) : null;
  }
  return (
    <div className="flex flex-col">
      <StudioMatchupShortcuts league={league} active={active} onSelect={onJump} />
      <StudioMatchupOdds league={league} game={game} bundle={bundle} {...form} />
      <div data-sample-root="dist">
        <MatchupSection
          section="share"
          controls={
            <div data-sample-controls="">
              <SegmentedControl label="Share stat" options={DIST_OPTIONS} value={shown} onChange={onDist} font="sans" scope="dist" />
            </div>
          }
        >
          <ScoringShareMock player={BLANK_PLAYER} seasonLabel={seasonLabel} usage={research.usage} />
        </MatchupSection>
      </div>
      <div {...flashKey(standOutTargets.top25)}>
        <MatchupSection section="top25">
          <Top25Mock row={research.top25} />
        </MatchupSection>
      </div>
      <MatchupSection section="splits">
        <SplitsMock row={research.splits} />
      </MatchupSection>
      <MatchupSection section="bench">
        <BenchMock row={research.bench} />
      </MatchupSection>
      <MatchupSection section="lineups">
        <CollegeLineupsMock
          row={research.lineups}
          playerId=""
          state={{ other: replay.fiveOther, onOther: replay.setFiveOther }}
          sample={sample}
          seasonLabel={seasonLabel}
          onSample={onSample}
        />
      </MatchupSection>
    </div>
  );
}
