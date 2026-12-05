import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeague, getSlate, getSlateDates } from "@/data/repository";
import { StudioMapScreen } from "@/features/studio/map/StudioMapScreen";

export const metadata: Metadata = { title: "Broadcast" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/map">;

export default async function StudioMapPage({ params }: Props) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const slates = await Promise.all(dates.map(async (entry) => [entry.date, await getSlate(league.id, entry.date)] as const));
  const games = slates.flatMap(([, slate]) => slate);
  return <StudioMapScreen league={league} dates={dates} games={games} />;
}
