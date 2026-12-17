import { getCachedLeaguePerformers, getRealSlateDates, getSavedPlayerNights } from "@/data/repository";
import { LeagueRail } from "@/features/studio/players/LeagueRail";
import { seasonFromQuery } from "@/lib/season";
import { playerSlate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** The best last-10 hit rates in the league, for the Players side card. */
export default async function StudioPlayersRail({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const [schedule, populated, performers] = await Promise.all([
    getRealSlateDates(league, season),
    getSavedPlayerNights(league),
    getCachedLeaguePerformers(season),
  ]);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const { date, today } = playerSlate(schedule, populated, requested);
  return <LeagueRail league={league} rows={performers.rows} dates={performers.dates} date={date} today={today} />;
}
