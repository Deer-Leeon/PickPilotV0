import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGamePlayers } from "@/data/repository";
import { LineupsStandOuts } from "@/features/game-detail/GameStandOuts";

type Props = PageProps<"/[league]/games/[gameId]/lineups">;

/** Side panel for a game's Lineups tab. */
export default function LineupsStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Lineups params={params} />
    </Suspense>
  );
}

async function Lineups({ params }: Pick<Props, "params">) {
  const { league, gameId } = await params;
  const rosters = await getGamePlayers(league, gameId);
  // The page itself shows "not found" for an unknown game. The panel just has nothing to say.
  if (!rosters) return <StandOutList items={[]} />;
  return <LineupsStandOuts league={league} rosters={rosters} />;
}
