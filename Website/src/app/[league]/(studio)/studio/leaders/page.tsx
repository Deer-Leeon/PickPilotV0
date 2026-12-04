import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeaders, getLeague, getSlate, getSlateDates } from "@/data/repository";
import { StudioLeadersScreen } from "@/features/studio/leaders/StudioLeadersScreen";
import { StudioPageSkeleton } from "@/features/studio/shell/StudioSkeletons";

export const metadata: Metadata = { title: "Leaders" };

type Props = PageProps<"/[league]/studio/leaders">;

export default function StudioLeadersPage({ params }: Props) {
  return (
    <Suspense fallback={<StudioPageSkeleton />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const slates = await Promise.all(dates.map(async (entry) => getSlate(league.id, entry.date)));
  const games = slates.flat();
  const rows = await getLeaders(league.id);
  return <StudioLeadersScreen league={league} dates={dates} games={games} rows={rows} />;
}
