import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedPlayerNight, getLeague, getRealSlateDates } from "@/data/repository";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { seasonFromQuery } from "@/lib/season";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Players" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/players">;

export default async function StudioPlayersPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const season = seasonFromQuery(query.season);
  const dates = await getRealSlateDates(league.id, season);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const night = await getCachedPlayerNight(season, date);
  const researchById = Object.fromEntries(night.research.map((item) => [item.player.id, item]));

  return (
    <StudioPlayersScreen
      league={league}
      dates={dates}
      date={date}
      today={today}
      night={night.games}
      games={broadcastPropBoard(night.games, night.matchups, new Map(Object.entries(researchById)))}
      researchById={researchById}
    />
  );
}
