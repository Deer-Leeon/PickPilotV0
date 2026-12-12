import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { StudioCardData } from "@/features/studio/games/StudioFaceOffCard";
import { StudioGamesScreen } from "@/features/studio/games/StudioGamesScreen";
import { getLeague, getRealGames, getRealInjuryCards, getRealSlateDates } from "@/data/repository";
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
  const [dates, games] = await Promise.all([getRealSlateDates(league.id, season), getRealGames(league.id, season)]);
  const injuries = await getRealInjuryCards(league.id, games);
  const cards: StudioCardData[] = games.map((game, index) => ({
    game,
    awayInjuries: injuries[index]?.away ?? [],
    homeInjuries: injuries[index]?.home ?? [],
  }));

  return <StudioGamesScreen league={league} dates={dates} cards={cards} />;
}
