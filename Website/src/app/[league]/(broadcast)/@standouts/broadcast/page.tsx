import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGameLines, getSlateDates, getSlatePlayers } from "@/data/repository";
import { BroadcastGamesStandOuts } from "@/features/broadcast/games/BroadcastGamesStandOuts";
import { broadcastSlateStandOuts } from "@/lib/research/standOuts/slate";
import { broadcastLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/broadcast">;

/** Side panel for Broadcast's Games page: for each date, its games' line records, price calls, absences and featured props. */
export default function BroadcastGamesStandOutsSlot({ params }: Props) {
  return (
    <Suspense fallback={<StandOutListSkeleton />}>
      <Slate params={params} />
    </Suspense>
  );
}

async function Slate({ params }: Pick<Props, "params">) {
  const { league } = await params;
  const [dates, slate] = await Promise.all([getSlateDates(league), getSlatePlayers(league)]);
  const games = await Promise.all(slate.map(async ({ game, rosters }) => ({ game, rosters, lines: await getGameLines(league, game.id) })));
  const today = defaultSlateDate(dates);
  const lists = Object.fromEntries(
    dates.map(({ date }) => [
      date,
      broadcastSlateStandOuts(
        games.filter(({ game }) => game.date === date),
        broadcastLinks(league, date === today ? undefined : date),
      ),
    ]),
  );
  return <BroadcastGamesStandOuts dates={dates} lists={lists} />;
}
