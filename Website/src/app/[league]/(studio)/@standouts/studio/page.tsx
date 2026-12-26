import { getNightCards, getRealSlateDates } from "@/data/repository";
import { StudioStandOuts } from "@/features/studio/shell/StudioStandOuts";
import { collegeSlateStandOuts } from "@/lib/research/standOuts/collegeSlate";
import { packStandOuts } from "@/lib/research/standOuts/packStandOuts";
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
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league, season);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const cards = await getNightCards(league, date);
  const links = studioLinks(league, date === today ? undefined : date, date);
  const lists = packStandOuts({
    [date]:
      league === "cbb"
        ? collegeSlateStandOuts(
            cards.map((card) => card.game),
            links,
          )
        : slateStandOuts(
            cards.map((card) => ({
              game: card.game,
              lines: null,
              rosters: {
                gameId: card.game.id,
                lineupStatus: "projected" as const,
                away: { team: card.game.away.team, starters: [], bench: [], injuries: card.awayInjuries },
                home: { team: card.game.home.team, starters: [], bench: [], injuries: card.homeInjuries },
              },
            })),
            links,
          ),
  });
  return <StudioStandOuts dates={dates} games={[]} by="date" lists={lists} />;
}
