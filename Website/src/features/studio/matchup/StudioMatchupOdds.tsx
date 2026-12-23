"use client";

import type { Game } from "@/data/types";
import type { MockupLastFiveClub } from "@/lib/research/studio/mockupLastFive";
import type { OddsLastEightDay } from "@/lib/research/studio/oddsLastEightDays";
import type { MockupStandingClub } from "@/lib/research/studio/mockupStandings";
import { gameWinPredictor } from "@/lib/research/studio/mockupWin";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { DataAge } from "../shared/DataAge";
import { MatchupSection } from "./MatchupSection";
import { StudioMainLinesCard } from "./StudioMainLinesCard";
import type { StudioMatchupBundle } from "./studioDuel";

/** The first section: the prices, each club's rank and splits, the win chance, rest, and last five. */
export function StudioMatchupOdds({
  league,
  game,
  bundle,
  lastFive,
  lastEightDays,
  standings,
  rest,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  lastFive: { away: MockupLastFiveClub; home: MockupLastFiveClub };
  lastEightDays: { away: readonly OddsLastEightDay[]; home: readonly OddsLastEightDay[] };
  standings: { away: MockupStandingClub; home: MockupStandingClub };
  rest: { away: MockupRestClub; home: MockupRestClub };
}) {
  const win = gameWinPredictor(game);
  return (
    <MatchupSection section="odds" controls={<DataAge kind="odds" games={[game]} />}>
      <StudioMainLinesCard
        league={league}
        game={game}
        awayInjuries={bundle.awayInjuries}
        homeInjuries={bundle.homeInjuries}
        lastFive={lastFive}
        lastEightDays={lastEightDays}
        standings={standings}
        win={win}
        rest={rest}
      />
    </MatchupSection>
  );
}
