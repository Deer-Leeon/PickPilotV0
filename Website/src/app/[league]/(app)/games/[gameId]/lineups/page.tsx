import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { getGame, getGameMatchup, getLeague } from "@/data/repository";
import { LineupsSection, LineupsSectionFallback } from "@/features/game-detail/LineupsSection";

type Props = PageProps<"/[league]/games/[gameId]/lineups">;

export default function GameLineupsPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="min-h-96 flex-1 rounded-2xl" />}>
      <Lineups params={params} />
    </Suspense>
  );
}

async function Lineups({ params }: Pick<Props, "params">) {
  const { league: leagueId, gameId } = await params;
  const [league, game, matchup] = await Promise.all([getLeague(leagueId), getGame(leagueId, gameId), getGameMatchup(leagueId, gameId)]);
  if (!league || !game || !matchup) notFound();

  const props = { league: league.id, game, matchup };
  return (
    <Suspense fallback={<LineupsSectionFallback {...props} />}>
      <LineupsSection {...props} />
    </Suspense>
  );
}
