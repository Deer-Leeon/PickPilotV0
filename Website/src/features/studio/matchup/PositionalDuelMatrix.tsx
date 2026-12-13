"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import type { Game, GameTeam, MatchupPosition, MatchupSample } from "@/data/types";
import type { LineupStanding } from "@/lib/research/expectedLineup";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { nested } from "../shared/styles";
import { ExpectedLineupCaption } from "./ExpectedLineupCaption";
import { SampleFigures } from "./SampleFigures";
import type { StudioDuelist } from "./studioDuel";

const POSITIONS: MatchupPosition[] = ["PG", "SG", "SF", "PF", "C"];

export interface StudioDuel {
  key: string;
  position: string;
  away: StudioDuelist;
  home: StudioDuelist;
}

/** Starters by position. A side with no counterpart is left out. */
export function buildDuels(awayStarters: readonly StudioDuelist[], homeStarters: readonly StudioDuelist[]): StudioDuel[] {
  return POSITIONS.flatMap((position) => {
    const away = awayStarters.find((entry) => entry.player.player.matchupPosition === position);
    const home = homeStarters.find((entry) => entry.player.player.matchupPosition === position);
    return away && home ? [{ key: position, position, away, home }] : [];
  });
}

/** Five lanes, away on the left and home on the right. Each player shows points, rebounds and assists. */
export function PositionalDuelMatrix({
  league,
  game,
  date,
  sample,
  status,
  awayStarters,
  homeStarters,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: MatchupSample;
  status: LineupStanding;
  awayStarters: readonly StudioDuelist[];
  homeStarters: readonly StudioDuelist[];
}) {
  const starters = buildDuels(awayStarters, homeStarters);
  if (starters.length === 0) {
    return <p className={cn(nested, "px-5 py-4 text-body text-fg-muted")}>The duels appear once both teams list their starters.</p>;
  }

  return (
    <div className={cn(nested, "p-5")}>
      <ExpectedLineupCaption status={status} />
      <div className="grid grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] items-center gap-3 pb-4">
        <TeamMark team={game.away} />
        <span />
        <TeamMark team={game.home} />
      </div>
      <div className="space-y-3">
        {starters.map((duel) => (
          <div key={duel.key} className="grid grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] items-center gap-3">
            <Starter league={league} date={date} entry={duel.away} sample={sample} color={game.away.team.color} />
            <span className="grid size-9 place-items-center justify-self-center rounded-full bg-card text-caption font-semibold text-fg-muted">{duel.position}</span>
            <Starter league={league} date={date} entry={duel.home} sample={sample} color={game.home.team.color} />
          </div>
        ))}
      </div>
    </div>
  );
}

function TeamMark({ team }: { team: GameTeam }) {
  return (
    <p className="relative z-0 flex min-w-0 items-center gap-2">
      <TeamWash color={team.team.color} quiet />
      <TeamLogo team={team.team} className="size-6!" />
      <span className="truncate text-label font-semibold text-fg">{team.team.abbr}</span>
    </p>
  );
}

/** One starter: name, position, and points, rebounds and assists. A narrow card drops the headshot and lists the figures as rows. */
function Starter({ league, date, entry, sample, color }: { league: string; date?: string; entry: StudioDuelist; sample: MatchupSample; color: string }) {
  const { player } = entry.player;
  const stamp = useStampStudio();
  const href = stamp(routes.studioPlayers(league, player.id, date));
  return (
    <div {...flashKey(standOutTargets.player(player.id))} className="relative z-0 @container min-w-0 rounded-lg bg-card px-3 py-2.5">
      <TeamWash color={color} quiet />
      <Link href={href} className="group flex min-w-0 items-center gap-3 max-sm:min-h-11">
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="hidden size-10! @[6.75rem]:flex" />
        <span className="min-w-0">
          <span className="block text-body font-semibold text-balance break-words text-fg group-hover:text-accent-fg">{player.name}</span>
          <span className="block text-caption text-fg-muted">{player.position}</span>
        </span>
      </Link>
      <SampleFigures line={entry.player.samples[sample]} layout="rows" />
    </div>
  );
}
