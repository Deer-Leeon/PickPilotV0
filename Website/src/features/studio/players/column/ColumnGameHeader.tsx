import { TeamLogo } from "@/components/media/TeamLogo";
import { ChevronDownIcon } from "@/components/shell/icons";
import type { Team } from "@/data/types";
import type { ColumnGame } from "@/lib/research/broadcast/playersColumn";
import { StudioLiveMark } from "../../shared/StudioLiveMark";

/** The inside of the open game's tile, on one line so its players get the room. */
export function ColumnGameHeader({ tile }: { tile: ColumnGame }) {
  const { game } = tile;
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="flex items-center gap-1.5 text-label font-semibold whitespace-nowrap text-fg">
          <Club team={game.away.team} />
          <span className="font-normal text-fg-muted">{tile.joiner}</span>
          <Club team={game.home.team} />
        </span>
        <span className="flex items-center gap-1.5 text-caption font-medium whitespace-nowrap text-fg-muted tabular-nums">
          <span aria-hidden="true" className="text-fg-subtle">
            ·
          </span>
          {game.status === "live" ? <StudioLiveMark /> : null}
          {tile.header || null}
        </span>
      </span>
      <ChevronDownIcon className="size-3.5 shrink-0 rotate-180 text-fg-subtle" />
    </>
  );
}

function Club({ team }: { team: Team }) {
  return <TeamLogo team={team} named className="size-7!" />;
}
