import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getSlatePlayers } from "@/data/repository";
import { PlayerIndex } from "@/features/player-research/PlayerIndex";
import { PlayerIndexSkeleton } from "@/features/player-research/PlayerIndexSkeleton";

export const metadata: Metadata = { title: "Player props" };

type Props = PageProps<"/[league]/players">;

export default function PlayersPage({ params }: Props) {
  return (
    <Suspense fallback={<PlayerIndexSkeleton />}>
      <Players params={params} />
    </Suspense>
  );
}

async function Players({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const [league, slate] = await Promise.all([getLeague(leagueId), getSlatePlayers(leagueId)]);
  if (!league) notFound();
  return <PlayerIndex league={league.id} slate={slate} />;
}
