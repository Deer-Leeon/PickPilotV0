"use client";

import { useId, type ReactNode } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { ChevronDownIcon } from "@/components/shell/icons";
import type { Team } from "@/data/types";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { ColumnGame } from "@/lib/research/broadcast/playersColumn";
import { StudioLiveMark } from "../../shared/StudioLiveMark";
import { ColumnGameHeader } from "./ColumnGameHeader";

const TILE = "grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 rounded-xl px-2 py-2 text-center";

/** One game: the away club, the tip or the score, then the home club. Open, it is a one-line header that stays at the top over its players. */
export function ColumnGameTile({
  tile,
  open,
  href,
  onToggle,
  surface,
  children,
}: {
  tile: ColumnGame;
  open: boolean;
  href: string;
  onToggle: () => void;
  /** The fill behind the list, so rows pass under a stuck tile unseen. */
  surface: string;
  children?: ReactNode;
}) {
  const { game } = tile;
  const id = useId();
  const inside = (
    <>
      <Club team={game.away.team} />
      <span className="flex min-w-16 flex-col items-center gap-0.5 whitespace-nowrap tabular-nums">
        {game.status === "live" ? <StudioLiveMark /> : <span className="text-caption font-medium text-fg-muted">{tile.top}</span>}
        {tile.bottom ? <span className="text-label font-semibold text-fg">{tile.bottom}</span> : null}
        {tile.hasPlayers ? <ChevronDownIcon className="size-3.5 text-fg-subtle" /> : null}
      </span>
      <Club team={game.home.team} />
      {tile.hasPlayers ? null : <span className="col-span-3 mt-1 text-caption text-fg-muted">No players yet</span>}
    </>
  );
  return (
    <li data-column-game={game.id}>
      {tile.hasPlayers ? (
        <div data-column-tile="" className={cn(open && cn("sticky top-0 z-10 pb-1", surface))}>
          <a
            href={href}
            role="button"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            aria-label={tile.name}
            onClick={(event) => openPlayerClick(event, onToggle)}
            onKeyDown={(event) => {
              if (event.key !== " ") return;
              event.preventDefault();
              onToggle();
            }}
            className={cn("transition-colors", open ? "flex min-h-11 w-full items-center gap-2 rounded-xl bg-accent-soft px-2.5 py-1.5 text-left" : cn(TILE, "bg-tint hover:bg-raised active:bg-raised"))}
          >
            {open ? <ColumnGameHeader tile={tile} /> : inside}
          </a>
        </div>
      ) : (
        <div role="group" aria-label={tile.name} className={cn(TILE, "bg-tint opacity-50")}>
          {inside}
        </div>
      )}
      {open ? <div id={id}>{children}</div> : null}
    </li>
  );
}

function Club({ team }: { team: Team }) {
  return (
    <span className="flex min-w-0 flex-col items-center gap-1">
      <TeamLogo team={team} className="size-8" />
      <span className="text-label font-semibold text-balance break-words text-fg">{team.nickname}</span>
    </span>
  );
}
