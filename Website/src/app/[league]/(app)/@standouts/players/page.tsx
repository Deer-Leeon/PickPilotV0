import { Suspense } from "react";
import { StandOutList, StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getLeague, getSlatePlayers } from "@/data/repository";
import { PlayerIndexStandOuts } from "@/features/player-research/PlayerIndexStandOuts";

type Props = PageProps<"/[league]/players">;

/** Side panel for the Props list. */
export default function PlayerIndexStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Slate params={params} />
    </Suspense>
  );
}

async function Slate({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const [league, slate] = await Promise.all([getLeague(leagueId), getSlatePlayers(leagueId)]);
  // The page itself shows "not found" for an unknown league. The panel just has nothing to say.
  if (!league) return <StandOutList items={[]} />;
  return <PlayerIndexStandOuts league={league.id} slate={slate} />;
}
