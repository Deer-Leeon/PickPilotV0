import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getGameMatchup, getLeague, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { broadcastPropBoard, resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { BroadcastPageSkeleton } from "@/features/broadcast/shell/BroadcastSkeletons";
import { BroadcastPropsScreen } from "@/features/broadcast/players/BroadcastPropsScreen";
import { legacyPropsRedirect } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";
import type { PlayerResearch } from "@/data/types";

export const metadata: Metadata = { title: "Players" };

type Props = PageProps<"/[league]/broadcast/players">;

export default function BroadcastPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<BroadcastPageSkeleton />}>
      <Board params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Board({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const legacy = legacyPropsRedirect(leagueId, query);
  if (legacy) redirect(legacy);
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
    <BroadcastPropsScreen
      league={league}
      dates={dates}
      date={date}
      today={today}
      night={games}
      games={broadcastPropBoard(games, matchups, research)}
      research={(playerId && research.get(playerId)) || null}
      researchFor={playerId}
    />
  );
}
