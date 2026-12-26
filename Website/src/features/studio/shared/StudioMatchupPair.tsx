"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import type { Game, GameTeam } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { RankedName } from "./RankedName";

/** The closed matchup shared by the Matchup header and the Players game: logo, abbreviation, record, and the score once there is one. */
export function StudioMatchupPair({ game, open = false, score = true }: { game: Game; open?: boolean; score?: boolean }) {
  return (
    <span className={cn("flex items-center", open ? "gap-3 max-sm:gap-1.5" : "gap-2")}>
      <MatchupTeam team={game.away} open={open} score={score} />
      <span aria-hidden="true" className="text-body font-medium text-fg-subtle">
        {game.neutral === true ? "vs" : "@"}
      </span>
      <MatchupTeam team={game.home} open={open} score={score} />
    </span>
  );
}

function MatchupTeam({ team, open, score }: { team: GameTeam; open: boolean; score: boolean }) {
  return (
    <span className={cn("relative z-0 flex items-center", open ? "gap-2 max-sm:gap-1 sm:gap-2.5" : "gap-2")}>
      <TeamWash color={team.team.color} hint />
      <TeamLogo team={team.team} className={open ? "size-7! max-sm:size-6!" : "size-7!"} />
      <span className={cn("font-display font-bold tracking-tight text-fg uppercase", open ? "text-title max-sm:text-body" : "text-title")}>
        <RankedName rank={team.rank} name={team.team.abbr} />
      </span>
      <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
      {score && typeof team.score === "number" ? <span className="text-label font-semibold text-fg tabular-nums">{team.score}</span> : null}
    </span>
  );
}
