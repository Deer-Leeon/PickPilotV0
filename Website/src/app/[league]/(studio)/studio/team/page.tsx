import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadStudioTeam } from "@/features/studio/team/loadTeam";
import { StudioTeamScreen } from "@/features/studio/team/StudioTeamScreen";

export const metadata: Metadata = { title: "Team" };

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

type Props = PageProps<"/[league]/studio/team">;

export default async function StudioTeamPage({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const data = await loadStudioTeam(leagueId, query.team, query.season);
  if (!data) notFound();
  return <StudioTeamScreen {...data} />;
}
