import { getCachedLeaguePerformers, getPlayersSlate } from "@/data/repository";
import { LeagueRail } from "@/features/studio/players/LeagueRail";
import { seasonFromQuery } from "@/lib/season";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** The best last-10 hit rates in the league, for the Players side card. */
export default async function StudioPlayersRail({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const [{ date, today }, performers] = await Promise.all([getPlayersSlate(league, query, season), getCachedLeaguePerformers(season)]);
  return <LeagueRail league={league} rows={performers.rows} dates={performers.dates} date={date} today={today} />;
}
