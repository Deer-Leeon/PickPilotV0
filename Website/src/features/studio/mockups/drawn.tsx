"use client";

import type { MatchupSample } from "@/data/types";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import type { MockupComparison } from "@/lib/research/studio/mockupComparison";
import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import type { MockupLineups } from "@/lib/research/studio/mockupLineups";
import type { MockupBench } from "@/lib/research/studio/mockupBench";
import type { MockupTop25 } from "@/lib/research/studio/mockupTop25";
import type { MockupSplits } from "@/lib/research/studio/mockupSplits";
import type { MockupPreview } from "@/lib/research/studio/mockupPreview";
import type { MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import type { MockupUsage } from "@/lib/research/studio/mockupUsage";
import type { MockupNight } from "@/lib/research/studio/mockupNight";
import type { MockupGroup, MockupWidgetId } from "./catalog";
import { AiPreviewMock } from "./widgets/AiPreviewMock";
import { BenchMock } from "./widgets/BenchMock";
import { CollegeLineupsMock, type FiveState } from "./widgets/CollegeLineupsMock";
import { ComparisonMock, type ComparisonState } from "./widgets/ComparisonMock";
import { GameMock, type LiveState } from "./widgets/GameMock";
import { HealthMock } from "./widgets/HealthMock";
import { InjuriesMock } from "./widgets/InjuriesMock";
import { LastFiveMock } from "./widgets/LastFiveMock";
import { LineupsMock } from "./widgets/LineupsMock";
import { OddsMock } from "./widgets/OddsMock";
import { ScoringShareMock } from "./widgets/ScoringShareMock";
import { SplitsMock } from "./widgets/SplitsMock";
import { StandingsMock } from "./widgets/StandingsMock";
import { TeamSelectorMock } from "./widgets/TeamSelectorMock";
import { Top25Mock } from "./widgets/Top25Mock";
import { WinPredictorMock } from "./widgets/WinPredictorMock";

/**
 * Scoring share, Health, and Win predictor sit at half the Players page, and Comparison at
 * the half of Lineups it takes on Matchup. The rest use the full page so both clubs fit,
 * and so does College's Scoring share, which draws both clubs side by side.
 */
export function mockupIsHalf(id: MockupWidgetId, group: MockupGroup): boolean {
  if (id === "share") return group !== "college";
  return id === "health" || id === "win" || id === "comparison";
}

/** The drawing for a tab, or nothing when it is still a slot. */
export function MockupDrawing({
  id,
  player,
  seasonLabel,
  rest,
  line,
  lastFive,
  standings,
  odds,
  comparison,
  compareState,
  injuries,
  lineups,
  sample,
  seasonShortLabel,
  onSample,
  live,
  bench,
  top25,
  splits,
  preview,
  liveState,
  startingFive,
  fiveState,
  usage,
  league,
  night,
}: {
  id: MockupWidgetId;
  player: MockupCastPlayer;
  seasonLabel: string;
  rest: MockupRest | undefined;
  line: MockupWin | undefined;
  lastFive: MockupLastFive | undefined;
  standings: MockupStandings | undefined;
  odds: MockupOdds | undefined;
  comparison: MockupComparison | undefined;
  compareState: ComparisonState;
  injuries: MockupInjuries | undefined;
  lineups: MockupLineups | undefined;
  sample: MatchupSample;
  seasonShortLabel: string;
  onSample: (sample: MatchupSample) => void;
  live: MockupLive | undefined;
  bench: MockupBench | undefined;
  top25: MockupTop25 | undefined;
  splits: MockupSplits | undefined;
  preview: MockupPreview | null;
  liveState: LiveState;
  startingFive: MockupCbbLineups | undefined;
  fiveState: FiveState;
  usage: MockupUsage | undefined;
  league: string;
  night: MockupNight | undefined;
}) {
  if (id === "share") return <ScoringShareMock player={player} seasonLabel={seasonLabel} usage={usage} />;
  if (id === "health") return <HealthMock rest={rest} />;
  if (id === "win") return <WinPredictorMock line={line} />;
  if (id === "last-five") return <LastFiveMock row={lastFive} />;
  if (id === "odds") return <OddsMock row={odds} />;
  if (id === "lineups") return <LineupsMock row={lineups} playerId={player.id} sample={sample} seasonLabel={seasonShortLabel} onSample={onSample} />;
  if (id === "comparison") return <ComparisonMock row={comparison} state={compareState} seasonLabel={seasonShortLabel} />;
  if (id === "injuries") return <InjuriesMock row={injuries} />;
  if (id === "game") return <GameMock row={live} state={liveState} headshotKey={player.headshotKey} />;
  if (id === "standings") return <StandingsMock row={standings} />;
  if (id === "bench") return <BenchMock row={bench} />;
  if (id === "top-25") return <Top25Mock row={top25} />;
  if (id === "splits") return <SplitsMock row={splits} />;
  if (id === "starting-five") {
    return (
      <CollegeLineupsMock
        row={startingFive}
        playerId={player.id}
        state={fiveState}
        sample={sample}
        seasonLabel={seasonShortLabel}
        onSample={onSample}
      />
    );
  }
  if (id === "ai") return <AiPreviewMock preview={preview} odds={odds} />;
  if (id === "teams") return <TeamSelectorMock league={league} night={night} />;
  return null;
}
