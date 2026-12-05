import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { StudioCardData } from "@/features/studio/games/StudioFaceOffCard";
import { StudioGamesScreen } from "@/features/studio/games/StudioGamesScreen";
import { getGameMatchup, getLeague, getSlate, getSlateDates } from "@/data/repository";

export const metadata: Metadata = { title: "Games" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio">;

export default async function StudioGamesPage({ params }: Props) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const slates = await Promise.all(dates.map(async (entry) => [entry.date, await getSlate(league.id, entry.date)] as const));
  const games = slates.flatMap(([, slate]) => slate);
  const cards: StudioCardData[] = await Promise.all(
    games.map(async (game) => {
      const matchup = await getGameMatchup(league.id, game.id);
      return {
        game,
        awayInjuries: matchup?.rosters.away.injuries ?? [],
        homeInjuries: matchup?.rosters.home.injuries ?? [],
      };
    }),
  );

  return <StudioGamesScreen league={league} dates={dates} cards={cards} />;
}
