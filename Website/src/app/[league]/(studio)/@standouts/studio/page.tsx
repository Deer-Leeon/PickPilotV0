import { getGameLines, getSlateDates, getSlatePlayers } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { slateStandOuts } from "@/lib/research/standOuts/slate";
import { studioLinks } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Side panel for Studio's Games page: for each date, the line records and absences the board shows. */
export default async function StudioGamesStandOutsSlot({ params }: Props) {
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
