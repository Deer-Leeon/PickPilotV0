import { getLeaguePerformers, getPlayersSlate } from "@/data/repository";
import { LeagueRail } from "@/features/studio/players/LeagueRail";
import { seasonFromQuery } from "@/lib/season";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** The best last-10 hit rates in the league, for the Players side card. College has none, so the card rests on Stand Outs. */
export default async function StudioPlayersRail({ params, searchParams }: Props) {
  const { league } = await params;
  if (league === "cbb") return null;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const [{ today }, performers] = await Promise.all([getPlayersSlate(league, query, season), getLeaguePerformers(league)]);
  return <LeagueRail league={league} rows={performers.rows} dates={performers.dates} today={today} />;
}
