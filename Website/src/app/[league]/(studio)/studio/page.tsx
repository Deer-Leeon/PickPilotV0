import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioGamesScreen } from "@/features/studio/games/StudioGamesScreen";
import { getLeague, getNightCards, getRealSlateDates } from "@/data/repository";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Games" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio">;

export default async function StudioGamesPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const season = seasonFromQuery(query.season);
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getRealSlateDates(league.id, season);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const cards = await getNightCards(league.id, date);

  return <StudioGamesScreen league={league} dates={dates} cards={cards} />;
}
