import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { StudioCardData } from "@/features/studio-games/StudioFaceOffCard";
import { StudioGamesScreen } from "@/features/studio-games/StudioGamesScreen";
import { StudioHold } from "@/features/studio-games/StudioShell";
import { getGameMatchup, getLeague, getSlate, getSlateDates } from "@/data/repository";

export const metadata: Metadata = { title: "Games Slate Studio" };

type Props = PageProps<"/[league]/studio">;

export default function StudioGamesPage({ params }: Props) {
  return (
    <Suspense fallback={<StudioHold />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<Props, "params">) {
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
        awayPace: matchup?.comparison.away.season.offense.pace.value ?? null,
        homePace: matchup?.comparison.home.season.offense.pace.value ?? null,
      };
    }),
  );

  return <StudioGamesScreen league={league} dates={dates} cards={cards} />;
}
