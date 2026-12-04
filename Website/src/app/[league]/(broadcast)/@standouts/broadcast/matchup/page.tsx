import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGameLines, getSlateDates, getSlatePlayers } from "@/data/repository";
import { MatchupStandOuts } from "@/features/broadcast/matchup/MatchupStandOuts";
import { studioMatchupViews } from "@/lib/research/standOuts/studio/matchup";
import { broadcastLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/broadcast/matchup">;

/**
 * Side panel for Broadcast's Matchup page: each game's stand-outs. The court
 * reads season figures and offers no stat of its own, so the form findings are
 * the season's, on points.
 */
export default function BroadcastMatchupStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Games params={params} />
    </Suspense>
  );
}

async function Games({ params }: Pick<Props, "params">) {
  const { league } = await params;
  const [dates, slate] = await Promise.all([getSlateDates(league), getSlatePlayers(league)]);
  const today = defaultSlateDate(dates);
  const games = await Promise.all(slate.map(async ({ game, rosters }) => ({ game, rosters, lines: await getGameLines(league, game.id) })));
  const lists = Object.fromEntries(
    games.map(({ game, rosters, lines }) => [
      game.id,
      studioMatchupViews({ game, rosters, lines, links: broadcastLinks(league, game.date === today ? undefined : game.date) })("season", "PTS"),
    ]),
  );
  return <MatchupStandOuts dates={dates} games={slate.map(({ game }) => game)} lists={lists} />;
}
