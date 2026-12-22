import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getRealSlateDates, getSharedSeasonGames } from "@/data/repository";
import { StudioMapScreen } from "@/features/studio/map/StudioMapScreen";
import { seasonFromQuery } from "@/lib/season";

export const metadata: Metadata = { title: "Broadcast" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/map">;

export default async function StudioMapPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const season = seasonFromQuery((await searchParams).season);
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, games] = await Promise.all([getRealSlateDates(league.id, season), getSharedSeasonGames(league.id, season)]);
  return <StudioMapScreen league={league} dates={dates} games={games} />;
}
