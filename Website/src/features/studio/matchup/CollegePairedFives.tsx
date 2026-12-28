"use client";

import type { MatchupSample } from "@/data/types";
import { cn } from "@/lib/cn";
import { pairCollegeFives, type CollegeLineupClub, type CollegeStarter } from "@/lib/research/studio/collegeLineups";
import { LineupStatus } from "../shared/lineups/LineupStatus";
import { LineupTeamMark } from "../shared/lineups/LineupTeamMark";
import { StarterCard } from "../shared/lineups/StarterCard";

const LANES = "grid grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] items-center gap-x-3";

export function collegeStarterSource(from: CollegeLineupClub["startersFrom"]): string | null {
  if (from === "flag") return "Starters from the saved flag";
  if (from === "tape") return "Starters from the opening floor";
  if (from === "minutes") return "Starters are the five with the most minutes";
  return null;
}

function ClubHead({ club }: { club: CollegeLineupClub }) {
  const source = collegeStarterSource(club.startersFrom);
  return (
    <div className="min-w-0">
      <LineupTeamMark team={club.team} />
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        {club.starters.length > 0 ? <LineupStatus status="confirmed" /> : null}
        {source ? <span className="text-caption text-fg-muted">{source}</span> : null}
      </div>
    </div>
  );
}

function Side({
  starter,
  sample,
  color,
  playerId,
}: {
  starter: CollegeStarter | null;
  sample: MatchupSample;
  color: string;
  playerId: string;
}) {
  if (!starter) return <div className="min-w-0" />;
  return <StarterCard player={starter.player} line={starter.samples[sample]} color={color} selected={starter.player.id === playerId} />;
}

/** Both clubs' fives, away left, home right, the saved letter between them. */
export function CollegePairedFives({
  away,
  home,
  sample,
  playerId,
}: {
  away: CollegeLineupClub;
  home: CollegeLineupClub;
  sample: MatchupSample;
  playerId: string;
}) {
  const rows = pairCollegeFives(away.starters, home.starters);
  if (away.starters.length === 0 && home.starters.length === 0) {
    return <p className="text-body text-fg-muted">Starters were not saved for this game.</p>;
  }
  return (
    <div>
      <div className={cn(LANES, "pb-4")}>
        <ClubHead club={away} />
        <span />
        <ClubHead club={home} />
      </div>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.key} className={LANES}>
            <Side starter={row.away} sample={sample} color={away.team.color} playerId={playerId} />
            <span className="grid size-9 place-items-center justify-self-center rounded-full bg-card text-caption font-semibold text-fg-muted">
              {row.letter}
            </span>
            <Side starter={row.home} sample={sample} color={home.team.color} playerId={playerId} />
          </div>
        ))}
      </div>
    </div>
  );
}
