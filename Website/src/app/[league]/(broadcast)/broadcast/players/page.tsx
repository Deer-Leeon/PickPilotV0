import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameMatchup, getLeague, getPlayerResearch, getSlate, getSlateDates } from "@/data/repository";
import { broadcastPropBoard } from "@/features/games-broadcast/broadcastProps";
import { BroadcastEnter, BroadcastRouteHold } from "@/features/games-broadcast/BroadcastEnter";
import { BroadcastPropsScreen } from "@/features/games-broadcast/BroadcastPropsScreen";
import { defaultSlateDate } from "@/lib/slateDate";
import type { PlayerResearch } from "@/data/types";

export const metadata: Metadata = { title: "Player Props" };

type Props = PageProps<"/[league]/broadcast/players">;

export default function BroadcastPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<BroadcastRouteHold />}>
      <BroadcastEnter>
        <Board params={params} searchParams={searchParams} />
      </BroadcastEnter>
    </Suspense>
  );
}

async function Board({ params, searchParams }: Props) {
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
  const ids = matchups.flatMap((matchup) =>
    matchup ? [matchup.rosters.away, matchup.rosters.home].flatMap((roster) => [...roster.starters, ...roster.bench].map((entry) => entry.player.id)) : [],
  );
  const research = new Map<string, PlayerResearch>();
  for (const detail of await Promise.all(ids.map((id) => getPlayerResearch(league.id, id)))) {
    if (detail) research.set(detail.player.id, detail);
  }

  return <BroadcastPropsScreen league={league} dates={dates} date={date} today={today} games={broadcastPropBoard(games, matchups, research)} />;
}
