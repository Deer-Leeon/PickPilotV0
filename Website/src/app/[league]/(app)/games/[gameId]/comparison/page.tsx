import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { getGame, getGameMatchup, getLeague } from "@/data/repository";
import { ComparisonSection, ComparisonSectionFallback } from "@/features/game-detail/ComparisonSection";

type Props = PageProps<"/[league]/games/[gameId]/comparison">;

export default function GameComparisonPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="min-h-96 flex-1 rounded-2xl" />}>
      <Comparison params={params} />
    </Suspense>
  );
}

async function Comparison({ params }: Pick<Props, "params">) {
  const { league: leagueId, gameId } = await params;
  const [league, game, matchup] = await Promise.all([getLeague(leagueId), getGame(leagueId, gameId), getGameMatchup(leagueId, gameId)]);
  if (!league || !game || !matchup) notFound();

  const props = { game, comparison: matchup.comparison };
  return (
    <Suspense fallback={<ComparisonSectionFallback {...props} />}>
      <ComparisonSection {...props} />
    </Suspense>
  );
}
