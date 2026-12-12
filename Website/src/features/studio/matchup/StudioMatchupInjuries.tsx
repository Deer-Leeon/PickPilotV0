"use client";

import type { Game } from "@/data/types";
import { SourceMark } from "@/components/ui/SourceMark";
import { cn } from "@/lib/cn";
import { nested } from "../shared/styles";
import { MatchupSection } from "./MatchupSection";
import { StudioInjuryImpact } from "./StudioInjuryImpact";
import { rotationNames, type StudioMatchupBundle } from "./studioDuel";

/** Both injury reports, side by side, each absence with the teammate it lifts when the note names one. */
export function StudioMatchupInjuries({ league, game, bundle, date }: { league: string; game: Game; bundle: StudioMatchupBundle; date?: string }) {
  const saved = game.status === "scheduled" && bundle.injuriesSaved;
  const players = rotationNames(bundle);
  return (
    <MatchupSection section="injuries" mark={saved ? <SourceMark source="pulled" /> : false}>
      {saved ? (
        <div className={cn(nested, "@container p-5")}>
          <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
            <StudioInjuryImpact league={league} date={date} team={game.away.team} injuries={bundle.awayInjuries} players={players} />
            <StudioInjuryImpact league={league} date={date} team={game.home.team} injuries={bundle.homeInjuries} players={players} />
          </div>
        </div>
      ) : (
        <p className={cn(nested, "px-5 py-4 text-body text-fg-muted")}>
          {game.status === "scheduled" ? "No injury report for this game." : "No injury report was saved for this game."}
        </p>
      )}
    </MatchupSection>
  );
}
