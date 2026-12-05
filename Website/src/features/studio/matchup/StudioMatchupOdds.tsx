"use client";

import type { Game } from "@/data/types";
import { MatchupSection } from "./MatchupSection";
import { StudioMainLinesCard } from "./StudioMainLinesCard";
import type { StudioMatchupBundle } from "./studioDuel";

/** The first section: the spread, moneyline and total. */
export function StudioMatchupOdds({ league, game, bundle }: { league: string; game: Game; bundle: StudioMatchupBundle }) {
  return (
    <MatchupSection section="odds">
      <StudioMainLinesCard league={league} game={game} awayInjuries={bundle.awayInjuries} homeInjuries={bundle.homeInjuries} />
    </MatchupSection>
  );
}
