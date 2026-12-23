import { getNightLeaders, getRealGames, getRealSlateDates } from "@/data/repository";
import { StudioLeadersStandOuts } from "@/features/studio/leaders/StudioLeadersStandOuts";
import { leaderStandOuts } from "@/lib/research/standOuts/leaders";
import { unpackLeaderBoard } from "@/lib/research/studio/leaderBoard";
import { filterStudioLeaders, rankStudioLeaders, studioLeadersQuery } from "@/lib/research/studio/studioLeaders";
import { studioLinks } from "@/lib/routes";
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
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const [games, board] = await Promise.all([getRealGames(league, season), getNightLeaders(league, date)]);
  const night = games.filter((game) => game.date === date);
  const { window, ...view } = studioLeadersQuery(query, night.map((game) => game.id));
  const ranked = rankStudioLeaders(filterStudioLeaders(unpackLeaderBoard(board), { date, ...view }), window);
  const items = leaderStandOuts(ranked, window, studioLinks(league, date === today ? undefined : date, date));
  return <StudioLeadersStandOuts league={league} dates={dates} games={night.map(({ id, date: day, startsAt }) => ({ id, date: day, startsAt }))} items={items} />;
}
