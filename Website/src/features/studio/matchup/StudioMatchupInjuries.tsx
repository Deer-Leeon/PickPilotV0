"use client";

import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { card } from "../shared/styles";
import { MatchupSection } from "./MatchupSection";
import { StudioInjuryImpact } from "./StudioInjuryImpact";
import { rotationNames, type StudioMatchupBundle } from "./studioDuel";

/** Both injury reports, each absence with the teammate it lifts when the note names one. */
export function StudioMatchupInjuries({ league, game, bundle, date }: { league: string; game: Game; bundle: StudioMatchupBundle; date?: string }) {
  const players = rotationNames(bundle);
  const none = bundle.awayInjuries.length === 0 && bundle.homeInjuries.length === 0;
  return (
    <MatchupSection section="injuries">
      <div className={cn(card, "@container p-5")}>
        {none ? (
          <p className="text-body text-fg-muted">No injuries reported for either team.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
            <StudioInjuryImpact league={league} date={date} teamName={game.away.team.nickname} injuries={bundle.awayInjuries} players={players} />
            <StudioInjuryImpact league={league} date={date} teamName={game.home.team.nickname} injuries={bundle.homeInjuries} players={players} />
          </div>
        )}
      </div>
    </MatchupSection>
  );
}
