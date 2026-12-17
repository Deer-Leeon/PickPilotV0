import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCachedLeaguePerformers, getCachedPlayerNight, getLeague, getRealSlateDates, getSavedPlayerNights } from "@/data/repository";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { routes } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";
import { playerSlate } from "@/lib/slateDate";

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
  const [schedule, populated] = await Promise.all([getRealSlateDates(league.id, season), getSavedPlayerNights(league.id)]);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const { dates, date, today } = playerSlate(schedule, populated, requested);
  if (requested && requested !== date) redirect(routes.studioPlayersOn(league.id, query, date === today ? undefined : date));
  const [night, performers] = await Promise.all([getCachedPlayerNight(season, date), getCachedLeaguePerformers(season)]);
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
      performers={performers.rows}
      performerDates={performers.dates}
    />
  );
}
