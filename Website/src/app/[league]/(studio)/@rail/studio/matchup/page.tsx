import { getRealGames, getRealSlateDates, getStandingConferences } from "@/data/repository";
import { StandingsRail } from "@/features/studio/matchup/StandingsRail";
import { conferenceTables } from "@/lib/research/studio/conferenceTable";
import { teamNextMatchupHref, type ClubGame } from "@/lib/search/destination";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

type Props = PageProps<"/[league]/studio/matchup">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Each club's conference before the game, for the Matchup side card. */
export default async function StudioMatchupRail({ params, searchParams }: Props) {
  const { league } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const [dates, games, conferences] = await Promise.all([
    getRealSlateDates(league, season),
    getRealGames(league, season),
    getStandingConferences(league),
  ]);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : today;
  const selected = dates.some((entry) => entry.date === requested) ? requested : today;
  const night = games.filter((game) => game.date === selected);
  const requestedGame = typeof query.game === "string" ? query.game : null;
  const game = night.find((entry) => entry.id === requestedGame) ?? night[0];
  if (!game) return null;
  const dated: ClubGame[] = games.map((entry) => ({
    id: entry.id,
    date: entry.date,
    startsAt: entry.startsAt,
    awayId: entry.away.team.id,
    homeId: entry.home.team.id,
    status: entry.status,
  }));
  const tables = conferenceTables(game, games, conferences);
  const nextGames = Object.fromEntries(tables.flatMap((table) => table.rows.map((row) => [row.team.id, teamNextMatchupHref(league, row.team.id, dated, today)])));
  return <StandingsRail game={game} tables={tables} nextGames={nextGames} />;
}
