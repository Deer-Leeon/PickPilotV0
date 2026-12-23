import { getNightLeaders, getRealGames, getRealSlateDates } from "@/data/repository";
import { StudioLeadersStandOuts } from "@/features/studio/leaders/StudioLeadersStandOuts";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/leaders">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Side panel for Studio's Leaders page: one night of posted player props. */
export default async function StudioLeadersStandOutsSlot({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league, season);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : defaultSlateDate(dates);
  const [games, rows] = await Promise.all([getRealGames(league, season), getNightLeaders(league, date)]);
  const night = games.filter((game) => game.date === date);
  const posted = rows.filter((row) => row.kind === "player" && row.price !== 0);
  return <StudioLeadersStandOuts league={league} dates={dates} games={night} rows={posted} />;
}
