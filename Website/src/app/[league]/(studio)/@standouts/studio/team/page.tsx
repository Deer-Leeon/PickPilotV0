import { StandOutList } from "@/components/ui/StandOutList";
import { TeamStandOuts } from "@/features/studio/team/TeamStandOuts";
import { loadStudioTeam } from "@/features/studio/team/loadTeam";

type Props = PageProps<"/[league]/studio/team">;

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Side panel for one club: the chart's rate, and this season's streak. */
export default async function StudioTeamStandOutsSlot({ params, searchParams }: Props) {
  const { league: leagueId } = await params;
  const query = await searchParams;
  const data = await loadStudioTeam(leagueId, query.team, query.season);
  // The page owns the not-found state. Calling it here would leave Studio's frame.
  if (!data) return <StandOutList items={[]} />;
  return <TeamStandOuts teamId={data.team.id} dates={data.dates} dated={data.dated} nights={data.nights} abbr={data.abbr} college={data.college} />;
}
