import { Suspense } from "react";
import { StandOutListSkeleton } from "@/components/ui/StandOutList";
import { getGameLines, getSlateDates, getSlatePlayers } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { slateStandOuts } from "@/lib/research/standOuts/slate";
import { studioLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio">;

/** Side panel for Studio's Games page: for each date, the line records and absences the board shows. */
export default function StudioGamesStandOutsSlot({ params }: Props) {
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
      slateStandOuts(
        games.filter(({ game }) => game.date === date),
        studioLinks(league, date === today ? undefined : date),
      ),
    ]),
  );
  return <StudioStandOuts dates={dates} games={[]} by="date" lists={lists} />;
}
