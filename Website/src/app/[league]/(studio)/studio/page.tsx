import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioGamesScreen } from "@/features/studio/games/StudioGamesScreen";
import { getCachedSeasonCards, getLeague, getRealSlateDates } from "@/data/repository";
import { seasonFromQuery } from "@/lib/season";

export const metadata: Metadata = { title: "Games" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio">;

export default async function StudioGamesPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const season = seasonFromQuery((await searchParams).season);
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, cards] = await Promise.all([getRealSlateDates(league.id, season), getCachedSeasonCards(season)]);

  return <StudioGamesScreen league={league} dates={dates} cards={cards} />;
}
