import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getSlateDates } from "@/data/repository";
import { StudioEmptyScreen } from "@/features/studio-games/StudioEmptyScreen";
import { StudioHold } from "@/features/studio-games/StudioShell";

export const metadata: Metadata = { title: "Props Studio" };

type Props = PageProps<"/[league]/studio/props">;

export default function StudioPropsPage({ params }: Props) {
  return (
    <Suspense fallback={<StudioHold />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<Props, "params">) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  return <StudioEmptyScreen league={league} dates={dates} active="props" />;
}
