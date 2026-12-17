"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { SideScroller } from "@/components/ui/SideScroller";
import { lastName } from "@/lib/format";
import type { StatId } from "@/data/types";
import { teammateSwing, type LogFilterChoice, type LogGame } from "@/lib/research/logFilters";
import type { BoxScoreStats } from "@/lib/research/stats";

export interface DrawerTeammate {
  id: string;
  name: string;
  headshotKey: string | null;
}

/** Teammates who have missed a game in this pool, with how his average moves when they sit. */
export function TeammateRow({
  teammates,
  games,
  stat,
  choice,
  onToggle,
}: {
  teammates: readonly DrawerTeammate[];
  games: readonly (LogGame & BoxScoreStats)[];
  stat: StatId;
  choice: LogFilterChoice;
  onToggle: (id: string) => void;
}) {
  const sat = teammates.flatMap((person) => {
    const missed = games.filter((game) => game.teammatesOut.includes(person.id)).length;
    return missed > 0 ? [{ person, missed, swing: teammateSwing(games, stat, person.id) }] : [];
  });
  sat.sort((a, b) => b.missed - a.missed || a.person.name.localeCompare(b.person.name));
  if (sat.length === 0) return null;
  const rules = sat
    .filter(({ person }) => /^[a-z0-9-]+$/.test(person.id))
    .map(({ person }) => `[data-prop-filters]:has(input[data-chip="out:${person.id}"]:checked) [data-log-cell]:not([data-out~="${person.id}"]){display:none !important}`)
    .join("");
  return (
    <div className="flex flex-col gap-2">
      {rules ? <style>{rules}</style> : null}
      <span className="text-caption font-semibold text-fg-soft">Teammates</span>
      <SideScroller>
        <div className="flex w-max gap-1.5">
          {sat.map(({ person, swing }) => {
            const id = `out:${person.id}`;
            const on = choice.chips.includes(id);
            const name = swing === null ? `${person.name} out` : `${person.name} out, ${signedTenth(swing)}`;
            return (
              <label key={person.id} className="relative flex w-16 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-1.5 has-[:checked]:!bg-selected has-[:checked]:[&_span]:!text-selected-fg has-[:checked]:[&_.pill]:!bg-transparent max-sm:min-h-11">
                <input type="checkbox" data-chip={id} defaultChecked={on} onClick={() => onToggle(id)} aria-label={name} className="absolute inset-0 cursor-pointer appearance-none" />
                <span className="pointer-events-none flex flex-col items-center gap-1">
                  <PlayerAvatar name={person.name} headshotKey={person.headshotKey} className="size-10!" />
                  <span className="max-w-full truncate text-caption text-fg">{lastName(person.name)}</span>
                  <span className="pill rounded-full bg-control px-1.5 text-caption text-fg-soft">Out</span>
                  {swing !== null ? <span className="text-caption text-fg-soft tabular-nums">{signedTenth(swing)}</span> : null}
                </span>
              </label>
            );
          })}
        </div>
      </SideScroller>
    </div>
  );
}

function signedTenth(value: number): string {
  const tenths = Math.round(value * 10) / 10;
  const text = tenths.toFixed(1);
  return tenths > 0 ? `+${text}` : text;
}
