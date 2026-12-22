import type { ReactNode } from "react";
import type { Player, SampleLine, Team } from "@/data/types";
import { LineupTeamMark } from "./LineupTeamMark";
import { StarterCard } from "./StarterCard";

export interface StarterEntry {
  player: Pick<Player, "id" | "name" | "headshotKey"> & { position: string };
  line: SampleLine;
}

/**
 * One club's starters: its mark with whatever sits beside it (a badge, a switch),
 * then a card each. No starters reads as `empty`, under the mark.
 */
export function StarterList({
  team,
  starters,
  playerId,
  empty,
  aside,
  label,
  digits,
}: {
  team: Team;
  starters: readonly StarterEntry[];
  /** His card is filled. */
  playerId: string;
  empty: string;
  aside?: ReactNode;
  /** A field label over the cards. */
  label?: ReactNode;
  digits?: 0 | 1;
}) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <LineupTeamMark team={team} />
        {aside}
      </div>
      {starters.length === 0 ? (
        <p className="mt-3 text-body text-fg-muted">{empty}</p>
      ) : (
        <>
          {label}
          <div className="mt-3 space-y-2">
            {starters.map((entry) => (
              <StarterCard key={entry.player.id} player={entry.player} line={entry.line} color={team.color} selected={entry.player.id === playerId} digits={digits} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
