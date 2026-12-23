import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getRealSlateDates, getRealGames } from "@/data/repository";
import { StudioMapScreen } from "@/features/studio/map/StudioMapScreen";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Broadcast" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/map">;

export default async function StudioMapPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, games] = await Promise.all([getRealSlateDates(league.id, season), getRealGames(league.id, season)]);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : defaultSlateDate(dates);
  return <StudioMapScreen league={league} dates={dates} games={games.filter((game) => game.date === date)} />;
}
