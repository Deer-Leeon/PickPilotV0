"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import type { Game, GameTeam } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { RankedName } from "./RankedName";

/** The closed matchup shared by the Matchup header and the Players game: logo, abbreviation, record, and the score once there is one. */
export function StudioMatchupPair({ game, open = false }: { game: Game; open?: boolean }) {
  return (
    <span className={cn("flex items-center", open ? "gap-3 max-sm:gap-1.5" : "gap-2")}>
      <MatchupTeam team={game.away} open={open} />
      <span aria-hidden="true" className="text-body font-medium text-fg-subtle">
        {game.neutral === true ? "vs" : "@"}
      </span>
      <MatchupTeam team={game.home} open={open} />
    </span>
  );
}

function MatchupTeam({ team, open }: { team: GameTeam; open: boolean }) {
  return (
    <span className={cn("relative z-0 flex items-center", open ? "gap-2 max-sm:gap-1 sm:gap-2.5" : "gap-2")}>
      <TeamWash color={team.team.color} hint />
      <TeamLogo team={team.team} className={open ? "size-7! max-sm:size-6!" : "size-7!"} />
      <span className={cn("font-display font-bold tracking-tight text-fg uppercase", open ? "text-title max-sm:text-body" : "text-title")}>
        <RankedName rank={team.rank} name={team.team.abbr} />
      </span>
      <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
      {typeof team.score === "number" ? <span className="text-label font-semibold text-fg tabular-nums">{team.score}</span> : null}
    </span>
  );
}
