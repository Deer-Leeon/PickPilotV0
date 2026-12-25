import { getLeaguePerformers, getNightLeaders, getPlayersSlate } from "@/data/repository";
import { CollegeLeagueRail } from "@/features/studio/players/CollegeLeagueRail";
import { LeagueRail } from "@/features/studio/players/LeagueRail";
import { loadCollegePlayers } from "@/features/studio/players/loadCollegePlayers";
import { unpackLeaderBoard } from "@/lib/research/studio/leaderBoard";
import { collegePerformers } from "@/lib/research/studio/collegePerformers";
import { seasonFromQuery } from "@/lib/season";

type Props = PageProps<"/[league]/studio/players">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** The best last-10 hit rates, for the Players side card. College lists that night's lined players when they have a real sample. */
export default async function StudioPlayersRail({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  if (league === "cbb") {
    const data = await loadCollegePlayers(league, query);
    if (!data) return null;
    const rows = collegePerformers(unpackLeaderBoard(await getNightLeaders(league, data.date)));
    if (rows.length === 0) return null;
    return <CollegeLeagueRail league={league} rows={rows} date={data.date} today={data.today} />;
  }
  const season = seasonFromQuery(query.season);
  const [{ today }, performers] = await Promise.all([getPlayersSlate(league, query, season), getLeaguePerformers(league)]);
  return <LeagueRail league={league} rows={performers.rows} dates={performers.dates} today={today} />;
}
