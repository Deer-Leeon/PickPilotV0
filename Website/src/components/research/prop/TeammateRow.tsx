"use client";

import { useId } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { InjuryMark } from "@/components/research/InjuryMark";
import { SideScroller } from "@/components/ui/SideScroller";
import { lastName } from "@/lib/format";
import type { StatId } from "@/data/types";
import { teammateAverages, teammateSide, teammateSwing, type LogFilterChoice, type LogGame, type TeammateSide } from "@/lib/research/logFilters";
import type { InjuryMark as Mark } from "@/lib/research/injuryMark";
import type { BoxScoreStats } from "@/lib/research/stats";

export interface DrawerTeammate {
  id: string;
  name: string;
  headshotKey: string | null;
  injury?: Mark;
}

const SIDES: readonly { side: TeammateSide; label: string }[] = [
  { side: "any", label: "Any" },
  { side: "with", label: "With" },
  { side: "without", label: "Without" },
];

/** The club's rotation, each with Any, With and Without. */
export function TeammateRow({
  teammates,
  listed = teammates,
  games,
  stat,
  choice,
  onToggle,
}: {
  teammates: readonly DrawerTeammate[];
  /** Cards to show. Search passes the matching names and keeps the rest mounted for the chart hide rules. */
  listed?: readonly DrawerTeammate[];
  games: readonly (LogGame & BoxScoreStats)[];
  stat: StatId;
  choice: LogFilterChoice;
  onToggle: (id: string) => void;
}) {
  const group = useId().replace(/:/g, "");
  if (teammates.length === 0) return null;
  const shown = new Set(listed.map((person) => person.id));
  const hidden = teammates.filter((person) => !shown.has(person.id));
  const rules = teammates
    .filter(({ id }) => /^[a-z0-9-]+$/.test(id))
    .flatMap(({ id }) => [
      `[data-prop-filters]:has(input[data-chip="out:${id}"]:checked) [data-log-cell]:not([data-out~="${id}"]){display:none !important}`,
      `[data-prop-filters]:has(input[data-chip="with:${id}"]:checked) [data-log-cell]:not([data-with~="${id}"]){display:none !important}`,
    ])
    .join("");
  return (
    <div className="flex flex-col gap-2">
      {rules ? <style>{rules}</style> : null}
      {listed.length > 0 ? (
        <>
          <span className="text-caption font-semibold text-fg-soft">Teammates</span>
          <SideScroller>
            <div className="flex w-max gap-2">
              {listed.map((person) => (
                <TeammateChoice key={person.id} group={group} person={person} games={games} stat={stat} choice={choice} onToggle={onToggle} />
              ))}
            </div>
          </SideScroller>
        </>
      ) : null}
      {hidden.map((person) => (
        <div key={person.id} hidden>
          <TeammateChoice group={group} person={person} games={games} stat={stat} choice={choice} onToggle={onToggle} />
        </div>
      ))}
    </div>
  );
}

function TeammateChoice({
  group,
  person,
  games,
  stat,
  choice,
  onToggle,
}: {
  group: string;
  person: DrawerTeammate;
  games: readonly (LogGame & BoxScoreStats)[];
  stat: StatId;
  choice: LogFilterChoice;
  onToggle: (id: string) => void;
}) {
  const side = teammateSide(choice.chips, person.id);
  const split = teammateAverages(games, stat, person.id);
  const swing = teammateSwing(games, stat, person.id);
  const covered = side === "with" ? split.withGames : side === "without" ? split.withoutGames : null;
  const change = swing === null || side === "any" ? null : side === "with" ? -swing : swing;
  const pick = (next: TeammateSide) => {
    if (next === "any") {
      if (side === "with") onToggle(`with:${person.id}`);
      if (side === "without") onToggle(`out:${person.id}`);
      return;
    }
    onToggle(next === "with" ? `with:${person.id}` : `out:${person.id}`);
  };
  return (
    <div data-teammate={person.id} className="flex w-max shrink-0 flex-col items-center gap-1 rounded-lg bg-card px-1.5 py-1.5">
      <PlayerAvatar name={person.name} headshotKey={person.headshotKey} className="size-10!" />
      <span className="max-w-full truncate text-caption text-fg">{lastName(person.name)}</span>
      {person.injury ? <InjuryMark mark={person.injury} className="max-sm:size-11" /> : null}
      <div role="radiogroup" aria-label={person.name} className="flex gap-0.5">
        {SIDES.map((item) => {
          const token = item.side === "any" ? undefined : item.side === "with" ? `with:${person.id}` : `out:${person.id}`;
          const on = side === item.side;
          return (
            <label
              key={item.side}
              className="relative inline-flex cursor-pointer items-center justify-center rounded-md bg-control px-1.5 py-1 text-caption text-fg-soft has-[:checked]:!bg-selected has-[:checked]:!font-semibold has-[:checked]:!text-selected-fg max-sm:h-11 max-sm:min-w-11"
            >
              <input
                type="radio"
                name={`${group}-${person.id}`}
                data-chip={token}
                data-teammate-any={item.side === "any" ? person.id : undefined}
                defaultChecked={on}
                onClick={() => pick(item.side)}
                aria-label={`${person.name} ${item.label}`}
                className="absolute inset-0 cursor-pointer appearance-none"
              />
              <span className="pointer-events-none">{item.label}</span>
            </label>
          );
        })}
      </div>
      {covered !== null ? (
        <span className="text-caption text-fg-soft tabular-nums">
          {change !== null ? `${signedTenth(change)} · ` : null}
          {covered === 1 ? "1 game" : `${covered} games`}
        </span>
      ) : null}
    </div>
  );
}

function signedTenth(value: number): string {
  const tenths = Math.round(value * 10) / 10;
  const text = tenths.toFixed(1);
  return tenths > 0 ? `+${text}` : text;
}
