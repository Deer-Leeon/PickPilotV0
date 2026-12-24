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
import type { StudioMatchupBundle } from "./studioDuel";
import type { MatchupForm } from "@/lib/research/studio/matchupForm";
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

/** College Matchup: Odds, then the gallery research cards. Game is only for a final. */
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
}) {
  const replay = useStudioMatchupReplay();
  const shown = asDist(dist);
  return (
    <div className="flex flex-col">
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
      <MatchupSection section="top25">
        <Top25Mock row={research.top25} />
      </MatchupSection>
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
      {game.status === "final" ? (
        <MatchupSection section="game">
          <GameMock
            row={research.live ?? undefined}
            halves={research.halves}
            headshotKey={null}
            state={{
              play: replay.play,
              shots: replay.shots,
              boxOther: replay.boxOther,
              onPlay: replay.setPlay,
              onShots: replay.setShots,
              onBoxOther: replay.setBoxOther,
            }}
          />
        </MatchupSection>
      ) : null}
    </div>
  );
}
