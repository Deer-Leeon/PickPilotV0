import type { Game } from "@/data/types";
import { SourceMark } from "@/components/ui/SourceMark";
import { nested } from "../shared/styles";
import { ExpectedLineupCaption } from "./ExpectedLineupCaption";
import { MatchupSection } from "./MatchupSection";
import { StudioCourtField } from "./StudioCourtField";
import type { StudioMatchupBundle } from "./studioDuel";

/** The court, full width, between Odds and Lineups. It draws once both sides have five starters. */
export function StudioMatchupCourt({ league, game, bundle, date }: { league: string; game: Game; bundle: StudioMatchupBundle; date?: string }) {
  const posted = bundle.awayStarters.length === 5 && bundle.homeStarters.length === 5;
  return (
    <MatchupSection section="court" mark={posted ? <SourceMark source="pulled" /> : false}>
      {posted ? (
        <div className="@container">
          <ExpectedLineupCaption status={bundle.rosters.lineupStatus} />
          <StudioCourtField key={`court-${game.id}`} league={league} game={game} rosters={bundle.rosters} date={date} />
        </div>
      ) : (
        <p className={`${nested} px-5 py-4 text-body text-fg-muted`}>The court appears once both teams are posted.</p>
      )}
    </MatchupSection>
  );
}
