import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import { getGame, getGameLines } from "@/data/repository";
import { GameLinesCards } from "@/features/game-detail/GameLinesCards";

type Props = PageProps<"/[league]/games/[gameId]/odds">;

export default function GameOddsPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <Odds params={params} />
    </Suspense>
  );
}

async function Odds({ params }: Pick<Props, "params">) {
  const { league, gameId } = await params;
  const [game, lines] = await Promise.all([getGame(league, gameId), getGameLines(league, gameId)]);
  if (!game || !lines) notFound();
  return <GameLinesCards league={league} game={game} lines={lines} />;
}
