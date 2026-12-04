import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getSlate, getSlateDates, getSlatePlayers } from "@/data/repository";
import { BroadcastPageSkeleton } from "@/features/broadcast/shell/BroadcastSkeletons";
import { BroadcastFallback, BroadcastScreen } from "@/features/broadcast/games/BroadcastScreen";

export const metadata: Metadata = { title: "Broadcast" };

type Props = PageProps<"/[league]/broadcast">;

export default function BroadcastPage({ params }: Props) {
  return (
    <Suspense fallback={<BroadcastPageSkeleton />}>
      <Slate params={params} />
    </Suspense>
  );
}

async function Slate({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const entries = await Promise.all(dates.map(async (entry) => [entry.date, await getSlate(league.id, entry.date)] as const));
  const slates = Object.fromEntries(entries);
  const players = await getSlatePlayers(league.id);
  const rosters = Object.fromEntries(players.map((entry) => [entry.game.id, entry.rosters]));

  // The selected date and game live in the URL, which only the browser knows.
  // Until they are read, the fallback shows the first game on today's slate.
  return (
    <Suspense fallback={<BroadcastFallback league={league} dates={dates} slates={slates} rosters={rosters} />}>
      <BroadcastScreen league={league} dates={dates} slates={slates} rosters={rosters} />
    </Suspense>
  );
}
