import { MapTeamLine, MapTripLine } from "@/components/research/map/MapGameLines";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { CloseButton } from "@/components/ui/CloseButton";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord, formatTipTime } from "@/lib/format";

/**
 * The chosen game under the map on a phone: the tip, both teams, the trip and
 * Research matchup. The prices stay in the list. The × lets the map have the
 * whole screen and leaves no game chosen.
 */
export function StudioMapSheet({
  game,
  matchupHref,
  onDismiss,
  className,
}: {
  game: Game;
  matchupHref: string;
  onDismiss: () => void;
  className?: string;
}) {
  return (
    <article aria-label="Chosen game" className={cn("mx-2 mb-2 shrink-0 rounded-xl bg-card py-1 pl-3 pr-1 shadow-2xl", className)}>
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-caption text-fg-muted tabular-nums">
          {formatTipTime(game.startsAt)}
          {game.network ? ` · ${game.network}` : ""}
        </p>
        <CloseButton aria-label="Close the game card" onClick={onDismiss} />
      </div>
      <div className="flex flex-col gap-1.5 pr-2">
        <MapTeamLine team={game.away.team} record={formatRecord(game.away.record)} wrap />
        <MapTeamLine team={game.home.team} record={formatRecord(game.home.record)} wrap />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 pr-1">
        <MapTripLine game={game} wrap className="min-w-0 flex-1 basis-48" />
        <span className="ml-auto shrink-0">
          <ResearchMatchupLink href={matchupHref} />
        </span>
      </div>
    </article>
  );
}
