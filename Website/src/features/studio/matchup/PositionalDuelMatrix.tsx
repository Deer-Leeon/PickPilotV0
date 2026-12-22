"use client";

import type { Game, InjuryReportEntry, MatchupPosition, MatchupSample } from "@/data/types";
import { starterStatus } from "@/lib/research/availability";
import type { LineupStanding } from "@/lib/research/expectedLineup";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { LineupStatus } from "../shared/lineups/LineupStatus";
import { LineupTeamMark } from "../shared/lineups/LineupTeamMark";
import { StarterCard } from "../shared/lineups/StarterCard";
import { nested } from "../shared/styles";
import type { StudioDuelist } from "./studioDuel";

const POSITIONS: MatchupPosition[] = ["PG", "SG", "SF", "PF", "C"];

/** Away and home cards, with the position between them once the box is wide enough. */
const LANES = "grid grid-cols-2 gap-x-2 @[30rem]:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] @[30rem]:items-center @[30rem]:gap-x-3";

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
  injuries,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: MatchupSample;
  status: LineupStanding;
  awayStarters: readonly StudioDuelist[];
  homeStarters: readonly StudioDuelist[];
  /** Tonight's report for each side while it is shown, so each starter gets a status tag. Null draws no tags. */
  injuries: { away: readonly InjuryReportEntry[]; home: readonly InjuryReportEntry[] } | null;
}) {
  const starters = buildDuels(awayStarters, homeStarters);
  if (starters.length === 0) {
    return <p className={cn(nested, "px-5 py-4 text-body text-fg-muted")}>The duels appear once both teams list their starters.</p>;
  }

  // A narrow box puts each position above its pair, so the two cards share the whole width.
  return (
    <div className="@container">
      <div data-duels="" className={cn(nested, "p-3 @[30rem]:p-5")}>
        <LineupStatus status={status} className="mb-3" />
        <div className={cn(LANES, "pb-4")}>
          <LineupTeamMark team={game.away.team} />
          <span className="hidden @[30rem]:block" />
          <LineupTeamMark team={game.home.team} />
        </div>
        <div className="space-y-3">
          {starters.map((duel) => (
            <div key={duel.key} className={cn(LANES, "gap-y-1.5")}>
              <Starter league={league} date={date} entry={duel.away} sample={sample} color={game.away.team.color} injuries={injuries?.away ?? null} />
              <span className="order-first col-span-2 justify-self-center rounded-full bg-card px-2 py-0.5 text-caption font-semibold text-fg-muted @[30rem]:order-none @[30rem]:col-span-1 @[30rem]:grid @[30rem]:size-9 @[30rem]:place-items-center @[30rem]:p-0">
                {duel.position}
              </span>
              <Starter league={league} date={date} entry={duel.home} sample={sample} color={game.home.team.color} injuries={injuries?.home ?? null} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Starter({
  league,
  date,
  entry,
  sample,
  color,
  injuries,
}: {
  league: string;
  date?: string;
  entry: StudioDuelist;
  sample: MatchupSample;
  color: string;
  injuries: readonly InjuryReportEntry[] | null;
}) {
  const { player } = entry.player;
  const stamp = useStampStudio();
  return (
    <StarterCard
      player={player}
      line={entry.player.samples[sample]}
      color={color}
      href={stamp(routes.studioPlayers(league, player.id, date))}
      flash
      status={injuries ? starterStatus(player.id, injuries) : undefined}
    />
  );
}
