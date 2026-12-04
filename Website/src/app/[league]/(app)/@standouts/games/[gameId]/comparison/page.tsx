import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGame, getGameMatchup, getLeague } from "@/data/repository";
import { ComparisonStandOuts } from "@/features/game-detail/GameStandOuts";

type Props = PageProps<"/[league]/games/[gameId]/comparison">;

/** Side panel for a game's Team comparison tab. */
export default function ComparisonStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Comparison params={params} />
    </Suspense>
  );
}

async function Comparison({ params }: Pick<Props, "params">) {
  const { league: leagueId, gameId } = await params;
  const [league, game, matchup] = await Promise.all([getLeague(leagueId), getGame(leagueId, gameId), getGameMatchup(leagueId, gameId)]);
  // The page itself shows "not found" for an unknown game. The panel just has nothing to say.
  if (!league || !game || !matchup) return <StandOutList items={[]} />;
  return <ComparisonStandOuts teamCount={league.teamCount} game={game} comparison={matchup.comparison} />;
}
