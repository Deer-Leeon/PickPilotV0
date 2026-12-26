import type { CollegeTeamView } from "@/lib/research/studio/collegeTeam";
import { teamRankedFinding, top25RecordFinding } from "./college";
import { pickStandOuts, type StandOut } from "./standOut";

/** College Team: the hero's AP rank, and the Top 25 record when the sample is large enough. */
export function collegeTeamStandOuts(college: Pick<CollegeTeamView, "rank" | "top25">): StandOut[] {
  const ranked = teamRankedFinding(college.top25.team, college.rank);
  const record = top25RecordFinding(college.top25);
  return pickStandOuts([ranked ? [ranked] : [], record ? [record] : []]);
}
