import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getRealGames, getRealLeaders, getRealSlateDates } from "@/data/repository";
import { StudioLeadersScreen } from "@/features/studio/leaders/StudioLeadersScreen";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Leaders" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/leaders">;

export default async function StudioLeadersPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const season = seasonFromQuery(query.season);
  const [dates, games] = await Promise.all([getRealSlateDates(league.id, season), getRealGames(league.id, season)]);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const night = games.filter((game) => game.date === date);
  const rows = await getRealLeaders(league.id, night);
  return <StudioLeadersScreen league={league} dates={dates} games={games} rows={rows} />;
}
