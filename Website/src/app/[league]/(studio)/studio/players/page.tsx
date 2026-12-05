import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { PlayerResearch } from "@/data/types";
import { getGameMatchup, getLeague, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { broadcastPropBoard, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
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
  const dates = await getSlateDates(league.id);
  const today = defaultSlateDate(dates);
  const requested = typeof query.date === "string" ? query.date : undefined;
  const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
  const games = await getSlate(league.id, date);
  const matchups = await Promise.all(games.map((game) => getGameMatchup(league.id, game.id)));
  const { playerId, partnerId } = resolveBroadcastPlayer(query, games, matchups);
  const ids = [playerId, partnerId].filter((id): id is string => id !== null);
  const research = new Map<string, PlayerResearch>();
  for (const detail of await Promise.all(ids.map((id) => getPlayerResearch(league.id, id)))) {
    if (detail) research.set(detail.player.id, detail);
  }

  return (
    <StudioPlayersScreen
      league={league}
      dates={dates}
      date={date}
      today={today}
      night={games}
      games={broadcastPropBoard(games, matchups, research)}
      research={(playerId && research.get(playerId)) || null}
      researchFor={playerId}
      partnerFor={partnerId}
    />
  );
}
