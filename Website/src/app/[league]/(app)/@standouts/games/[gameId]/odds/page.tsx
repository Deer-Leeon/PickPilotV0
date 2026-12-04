import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGame, getGameLines } from "@/data/repository";
import { LinesStandOuts } from "@/features/game-detail/GameStandOuts";

type Props = PageProps<"/[league]/games/[gameId]/odds">;

/** Side panel for a game's Odds tab. */
export default function OddsStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Odds params={params} />
    </Suspense>
  );
}

async function Odds({ params }: Pick<Props, "params">) {
  const { league, gameId } = await params;
  const [game, lines] = await Promise.all([getGame(league, gameId), getGameLines(league, gameId)]);
  // The page itself shows "not found" for an unknown game. The panel just has nothing to say.
  if (!game || !lines) return <StandOutList items={[]} />;
  return <LinesStandOuts game={game} lines={lines} />;
}
