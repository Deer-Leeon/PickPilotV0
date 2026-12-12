"use client";

import type { CSSProperties } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { CheckIcon } from "@/components/shell/icons";
import type { Team } from "@/data/types";
import { cn } from "@/lib/cn";
import type { SlatePhase } from "@/lib/slateGroups";
import { StudioSearchField } from "../shared/StudioSearchField";

const STACK_LIMIT = 4;

/**
 * One round plate. A wide wordmark and a pale mark both sit on the same light
 * ground, clipped to the circle, so neither spills into the next club.
 */
export function LogoDisc({ team, className, style }: { team: Team; className?: string; style?: CSSProperties }) {
  return (
    <span style={style} className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-fg ring-2 ring-panel sm:ring-raised", className)}>
      <TeamLogo bare team={team} className="size-[86%]" />
    </span>
  );
}

/** The chosen clubs on a night, overlapping, with a quiet count past four. */
export function NightLogos({ teams }: { teams: readonly Team[] }) {
  const shown = teams.slice(0, STACK_LIMIT);
  const extra = teams.length - shown.length;
  return (
    <span className="flex items-center" aria-hidden="true">
      {shown.map((team, index) => (
        <LogoDisc key={team.id} team={team} className={cn("relative size-9", index > 0 && "-ml-3.5")} style={{ zIndex: index }} />
      ))}
      {extra > 0 ? <span className="relative ml-1 text-caption text-fg-muted" style={{ zIndex: shown.length }}>+{extra}</span> : null}
    </span>
  );
}

/**
 * Chosen clubs, in the order they were added. Each plate covers about a third
 * of the one before it. On a phone the button stays a 44px square; the plate
 * hangs past it and ignores the pointer, so the square underneath still answers the tap.
 */
export function TeamStack({ teams, roomy, onRemove }: { teams: readonly Team[]; roomy: boolean; onRemove: (id: string) => void }) {
  if (teams.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center px-1 py-0.5" role="group" aria-label="Chosen teams">
      {teams.map((team, index) => (
        <button
          key={team.id}
          type="button"
          aria-label={`Remove ${team.fullName}`}
          onClick={() => onRemove(team.id)}
          style={{ zIndex: index }}
          className={cn(
            "relative flex shrink-0 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-accent",
            roomy ? "size-11 max-h-11 max-w-11" : cn("size-9", index > 0 && "-ml-3.5"),
          )}
        >
          <LogoDisc team={team} className={cn("pointer-events-none", roomy ? "size-13" : "size-9")} />
        </button>
      ))}
    </div>
  );
}

/** Clubs matching the search. Choosing one does not leave the menu. */
export function TeamResults({ teams, chosen, roomy, onToggle }: { teams: readonly Team[]; chosen: ReadonlySet<string>; roomy: boolean; onToggle: (team: Team) => void }) {
  if (teams.length === 0) return <p className="px-3 py-6 text-center text-label text-fg-muted">No team matches that.</p>;
  return (
    <div className={cn("flex flex-col gap-0.5", roomy && "p-2")}>
      {teams.map((team) => {
        const selected = chosen.has(team.id);
        return (
          <button
            key={team.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggle(team)}
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-3 text-left outline-none focus-visible:bg-active",
              roomy ? "min-h-12" : "py-2",
              selected ? "bg-active text-fg" : "text-fg-soft hover:bg-active hover:text-fg active:bg-active",
            )}
          >
            <LogoDisc team={team} className="size-8" />
            <span className="min-w-0 flex-1">
              <span className={cn("text-body", selected ? "font-semibold" : "font-medium")}>{team.abbr}</span>
              <span className="ml-2 text-label text-fg-muted">{team.nickname}</span>
            </span>
            {selected ? <CheckIcon className="size-3.5 shrink-0 text-menu-check" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function DateMenuBar({
  roomy,
  query,
  onQuery,
  browsing,
  onBrowse,
  teams,
  onRemove,
  phases,
  phaseId,
  monthId,
  onPhase,
  onMonth,
}: {
  roomy: boolean;
  query: string;
  onQuery: (value: string) => void;
  browsing: boolean;
  onBrowse: () => void;
  teams: readonly Team[];
  onRemove: (id: string) => void;
  phases: readonly SlatePhase[];
  phaseId: string | null;
  monthId: string | null;
  onPhase: (phase: SlatePhase) => void;
  onMonth: (monthId: string) => void;
}) {
  const phase = phases.find((item) => item.id === phaseId) ?? null;
  return (
    <div data-date-jumps className={cn("flex shrink-0 flex-col gap-1.5 px-1.5 pt-1.5 pb-2", roomy ? "bg-panel" : "bg-raised")}>
      <div className="flex items-stretch gap-1.5">
        <StudioSearchField value={query} onChange={onQuery} label="Teams" className="min-w-0 flex-1" />
        <button
          type="button"
          aria-pressed={browsing}
          aria-label="All teams"
          onClick={onBrowse}
          className={cn(
            "shrink-0 rounded-lg px-2.5 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent",
            roomy ? "min-h-11 min-w-11 text-label" : "text-caption",
            browsing ? "bg-active text-fg" : "bg-tint text-fg-muted hover:bg-active hover:text-fg active:bg-active",
          )}
        >
          All
        </button>
      </div>
      <TeamStack teams={teams} roomy={roomy} onRemove={onRemove} />
      {phases.length > 0 ? (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Season phases">
          {phases.map((item) => (
            <JumpChip key={item.id} roomy={roomy} current={item.id === phaseId} onClick={() => onPhase(item)}>
              {item.label}
            </JumpChip>
          ))}
        </div>
      ) : null}
      {phase && phase.months.length > 0 ? (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Months">
          {phase.months.map((item) => (
            <JumpChip key={item.id} roomy={roomy} current={item.id === monthId} onClick={() => onMonth(item.id)}>
              {item.label}
            </JumpChip>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function JumpChip({ roomy, current, onClick, children }: { roomy: boolean; current: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-current={current ? "true" : undefined}
      onClick={onClick}
      className={cn(
        "rounded-full px-2.5 font-semibold whitespace-nowrap outline-none focus-visible:bg-active",
        roomy ? "min-h-11 min-w-11 text-label" : "h-7 text-caption",
        current ? "bg-active text-fg" : "bg-tint text-fg-muted hover:bg-active hover:text-fg active:bg-active",
      )}
    >
      {children}
    </button>
  );
}
