import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import type { Team } from "@/data/types";

/** A club over its starters: the logo and abbreviation on a quiet wash of its colour. */
export function LineupTeamMark({ team }: { team: Team }) {
  return (
    <p className="relative z-0 flex min-w-0 items-center gap-2">
      <TeamWash color={team.color} quiet />
      <TeamLogo team={team} className="size-6!" />
      <span className="text-label font-semibold whitespace-nowrap text-fg">{team.abbr}</span>
    </p>
  );
}
