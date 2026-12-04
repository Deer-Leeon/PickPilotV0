import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGameLines, getSlateDates, getSlatePlayers } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { studioMatchupViews } from "@/lib/research/standOuts/studio/matchup";
import { matchupViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { studioLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/matchup">;

/** Side panel for Studio's Matchup page: each game's stand-outs, for every sample and duel stat the page offers. */
export default function StudioMatchupStandOutsSlot({ params }: Props) {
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
    games.flatMap(({ game, rosters, lines }) => {
      const view = studioMatchupViews({ game, rosters, lines, links: studioLinks(league, game.date === today ? undefined : game.date) });
      return STAT_WINDOWS.flatMap((window) => EDGE_STATS.map((stat) => [matchupViewKey(game.id, window, stat), view(window, stat)]));
    }),
  );
  return <StudioStandOuts dates={dates} games={slate.map(({ game }) => game)} by="gameView" lists={lists} />;
}
