import { TeamLogo } from "@/components/media/TeamLogo";
import type { Team } from "@/data/types";

/** Both clubs of a game, side by side. */
export function ClubPair({ away, home }: { away: Team; home: Team }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      <TeamLogo team={away} className="size-7!" />
      <TeamLogo team={home} className="size-7!" />
    </span>
  );
}
