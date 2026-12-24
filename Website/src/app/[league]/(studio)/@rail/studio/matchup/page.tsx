import { getCbbPolls, getRealGames, getRealSlateDates, getStandingConferences } from "@/data/repository";
import { StandingsRail } from "@/features/studio/matchup/StandingsRail";
import { conferenceTables } from "@/lib/research/studio/conferenceTable";
import { conferencesFromGames } from "@/lib/research/studio/mockupStandings";
import { apRankBefore } from "@/lib/research/studio/mockupTop25";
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
  const [dates, games, nbaConferences, polls] = await Promise.all([
    getRealSlateDates(league, season),
    getRealGames(league, season),
    getStandingConferences(league),
    league === "cbb" ? getCbbPolls() : Promise.resolve([]),
  ]);
  const conferences = league === "cbb" ? conferencesFromGames(games) : nbaConferences;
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
  const apRankByAbbr =
    league === "cbb"
      ? Object.fromEntries(
          games.flatMap((entry) => [entry.away.team, entry.home.team]).map((team) => [team.abbr, apRankBefore(polls, team.id.replace(/^cbb-/, ""), game.startsAt)]),
        )
      : {};
  const tables = conferenceTables(game, games, conferences, apRankByAbbr);
  const nextGames = Object.fromEntries(tables.flatMap((table) => table.rows.map((row) => [row.team.id, teamNextMatchupHref(league, row.team.id, dated, today)])));
  return <StandingsRail game={game} tables={tables} nextGames={nextGames} />;
}
