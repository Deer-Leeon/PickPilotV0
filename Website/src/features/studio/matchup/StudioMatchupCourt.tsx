import type { Game, GameMatchup } from "@/data/types";
import { nested } from "../shared/styles";
import { MatchupSection } from "./MatchupSection";
import { StudioCourtField } from "./StudioCourtField";
import type { StudioMatchupBundle } from "./studioDuel";

/** The court, full width, between Odds and Lineups. */
export function StudioMatchupCourt({ league, game, bundle, date }: { league: string; game: Game; bundle: StudioMatchupBundle; date?: string }) {
  const matchup = courtMatchup(bundle);
  return (
    <MatchupSection section="court">
      {matchup ? (
        <div className="@container">
          <StudioCourtField key={`court-${game.id}`} league={league} game={game} matchup={matchup} date={date} />
        </div>
      ) : (
        <p className={`${nested} px-5 py-4 text-body text-fg-muted`}>The court appears once both teams are posted.</p>
      )}
    </MatchupSection>
  );
}

function courtMatchup(bundle: StudioMatchupBundle): GameMatchup | null {
  if (!bundle.awayTeam || !bundle.homeTeam) return null;
  return {
    rosters: bundle.rosters,
    comparison: { away: bundle.awayTeam.profile, home: bundle.homeTeam.profile },
    spotlightPlayer: null,
  };
}
