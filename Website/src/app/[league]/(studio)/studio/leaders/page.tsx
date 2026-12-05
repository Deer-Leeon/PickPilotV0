import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLeaders, getLeague, getSlate, getSlateDates } from "@/data/repository";
import { StudioLeadersScreen } from "@/features/studio/leaders/StudioLeadersScreen";

export const metadata: Metadata = { title: "Leaders" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/leaders">;

export default async function StudioLeadersPage({ params }: Props) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const dates = await getSlateDates(league.id);
  const slates = await Promise.all(dates.map(async (entry) => getSlate(league.id, entry.date)));
  const games = slates.flat();
  const rows = await getLeaders(league.id);
  return <StudioLeadersScreen league={league} dates={dates} games={games} rows={rows} />;
}
