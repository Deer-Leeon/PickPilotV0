import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getPlayerResearch, getSlatePlayers, getSlateDates } from "@/data/repository";
import { StudioPlayersSkeleton } from "@/features/studio/shell/StudioSkeletons";
import { StudioPlayersScreen } from "@/features/studio/players/StudioPlayersScreen";
import { resolveStudioPlayers } from "@/lib/research/studio/studioPlayer";

export const metadata: Metadata = { title: "Players" };

type Props = PageProps<"/[league]/studio/players">;

export default function StudioPlayersPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StudioPlayersSkeleton />}>
      <Load params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Load({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, slate] = await Promise.all([getSlateDates(league.id), getSlatePlayers(league.id)]);
  const { night, roster, playerId } = resolveStudioPlayers(dates, slate, query);
  const research = playerId ? await getPlayerResearch(league.id, playerId) : null;
  return (
    <StudioPlayersScreen
      league={league}
      dates={dates}
      games={night.map((entry) => entry.game)}
      roster={roster}
      boards={night}
      research={research}
    />
  );
}
