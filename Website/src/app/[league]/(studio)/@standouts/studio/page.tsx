import { getCachedSeasonCards, getRealSlateDates } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { slateStandOuts } from "@/lib/research/standOuts/slate";
import { studioLinks } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Side panel for Studio's Games page: absences from the saved list. A line record needs a trend the feed does not have, so those stay out. */
export default async function StudioGamesStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const season = seasonFromQuery((await searchParams).season);
  const [dates, cards] = await Promise.all([getRealSlateDates(league, season), getCachedSeasonCards(season)]);
  const today = defaultSlateDate(dates);
  const lists = Object.fromEntries(
    dates.map(({ date }) => [
      date,
      slateStandOuts(
        cards
          .filter((card) => card.game.date === date)
          .map((card) => ({
            game: card.game,
            lines: null,
            rosters: {
              gameId: card.game.id,
              lineupStatus: "projected" as const,
              away: { team: card.game.away.team, starters: [], bench: [], injuries: card.awayInjuries },
              home: { team: card.game.home.team, starters: [], bench: [], injuries: card.homeInjuries },
            },
          })),
        studioLinks(league, date === today ? undefined : date, season),
      ),
    ]),
  );
  return <StudioStandOuts dates={dates} games={[]} by="date" lists={lists} />;
}
