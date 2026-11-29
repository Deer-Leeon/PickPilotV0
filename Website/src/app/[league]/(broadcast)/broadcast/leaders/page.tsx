import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeaders, getLeague, getSlate, getSlateDates } from "@/data/repository";
import { BroadcastEnter, BroadcastRouteHold } from "@/features/games-broadcast/BroadcastEnter";
import { BroadcastLeadersScreen } from "@/features/games-broadcast/BroadcastLeadersScreen";
import { defaultSlateDate } from "@/lib/slateDate";

export const metadata: Metadata = { title: "Hit-Rate Leaders" };

type Props = PageProps<"/[league]/broadcast/leaders">;

export default function BroadcastLeadersPage({ params, searchParams }: Props) {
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
  const [slate, rows] = await Promise.all([getSlate(league.id, date), getLeaders(league.id)]);
  const games = slate.map((game) => ({ id: game.id, label: `${game.away.team.abbr} @ ${game.home.team.abbr}` }));

  return <BroadcastLeadersScreen league={league} dates={dates} date={date} today={today} games={games} rows={rows} />;
}
