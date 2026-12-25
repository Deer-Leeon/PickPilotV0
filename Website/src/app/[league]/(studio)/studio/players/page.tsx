import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLeague, getPlayerNightView, getPlayersSlate } from "@/data/repository";
import { loadCollegePlayers } from "@/features/studio/players/loadCollegePlayers";
import { StudioCollegePlayersScreen } from "@/features/studio/players/StudioCollegePlayersScreen";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { routes } from "@/lib/routes";
import { seasonFromQuery } from "@/lib/season";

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
  const { dates, date, today, requestedDate } = await getPlayersSlate(league.id, query, season);
  if (requestedDate && requestedDate !== date) redirect(routes.studioPlayersOn(league.id, query, date === today ? undefined : date));

  if (league.id === "cbb") {
    const data = await loadCollegePlayers(league.id, query);
    if (!data) notFound();
    if (data.date !== date) redirect(routes.studioPlayersOn(league.id, query, data.date === data.today ? undefined : data.date));
    return <StudioCollegePlayersScreen {...data} />;
  }

  const playerId = typeof query.player === "string" ? query.player : null;
  const night = await getPlayerNightView(league.id, date, playerId);
  const { version, games, matchups, rows } = night;

  return (
    <StudioPlayersScreen
      league={league}
      dates={dates}
      server={{ date, today, version, games, matchups, rows, research: Object.fromEntries(night.research.map((item) => [item.player.id, item])) }}
      loadedPlayer={playerId}
    />
  );
}
