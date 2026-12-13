import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { travelLine } from "@/lib/map/flightTip";
import { MiniFlight } from "./MiniFlight";

/** One team on a map card: logo, full name and record. `wrap` lets a long name take a second line instead of being cut. */
export function MapTeamLine({ team, record, wrap = false }: { team: Game["away"]["team"]; record: string; wrap?: boolean }) {
  return (
    <span className={cn("relative z-0 flex min-w-0 gap-1.5", wrap ? "items-start" : "items-center")}>
      <TeamWash color={team.color} />
      <TeamLogo team={team} className="size-6!" />
      <span className={cn("min-w-0 text-label font-semibold text-fg", wrap ? "flex-1 break-words" : "truncate")}>{team.fullName}</span>
      <span className="shrink-0 text-caption text-fg-muted tabular-nums">{record}</span>
    </span>
  );
}

/** The visitor's trip with a small drawing of the flight, or nothing when the trip is unknown. */
export function MapTripLine({ game, wrap = false, className }: { game: Game; wrap?: boolean; className?: string }) {
  const travel = travelLine(game);
  if (!travel) return null;
  return (
    <p className={cn("flex min-w-0 items-center gap-1.5 text-caption text-fg-soft tabular-nums", className)} aria-live="polite">
      <MiniFlight game={game} className="h-5 w-9 shrink-0" />
      <span className={cn("min-w-0", wrap ? "break-words" : "truncate")}>{travel}</span>
    </p>
  );
}
