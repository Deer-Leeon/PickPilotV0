"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { GradeBadge } from "@/components/ui/Badge";
import type { GameRoster, Position, RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { routes } from "@/lib/routes";
import type { CourtHover } from "./CourtLineupTokens";
import { featuredOverLeg, sameDuel, type SelectedDuel } from "./duel";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

interface StarterStripProps {
  league: string;
  roster: GameRoster;
  opponentAbbr: string;
  atHome: boolean;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  onOpenLineup: () => void;
}

interface StripRow {
  key: string;
  entry: RotationPlayer;
  position: Position;
  starterIndex: number | null;
}

/** One side's rotation. The row opens the court spotlight. The prop chip saves the Over. */
export function StarterStrip({ league, roster, opponentAbbr, atHome, selected, hovered, onSelect, onHover, onOpenLineup }: StarterStripProps) {
  const { legs, toggle } = useSlip();
  const [full, setFull] = useState(false);
  const side = atHome ? "home" : "away";
  const starters: StripRow[] = POSITIONS.flatMap((position, index) => {
    const entry = roster.starters[index];
    return entry ? [{ key: position, entry, position, starterIndex: index }] : [];
  });
  const rows: StripRow[] = full
    ? [...starters, ...roster.bench.map((entry) => ({ key: entry.player.id, entry, position: entry.player.position, starterIndex: null }))]
    : starters;

  return (
    <section className="flex flex-col rounded-xl border border-white/10 bg-[#11141B]/85 p-3 lg:h-full lg:min-h-0">
      <header className="mb-2 shrink-0 px-1">
        <button type="button" onClick={onOpenLineup} data-open-lineup="" aria-label={`Compare ${roster.team.nickname} starters`} className="flex items-center gap-2 text-left">
          <TeamLogo team={roster.team} className="size-6" />
          <h2 className="text-xs font-semibold tracking-[0.16em] text-warm">{roster.team.nickname.toUpperCase()}</h2>
        </button>
        <div className="mt-1.5 flex gap-0.5 rounded-full bg-white/5 p-0.5">
          <RotationButton pressed={!full} onClick={() => setFull(false)}>
            Starters
          </RotationButton>
          <RotationButton pressed={full} onClick={() => setFull(true)}>
            Full Rotation
          </RotationButton>
        </div>
      </header>
      <ol className="space-y-1.5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {rows.map((row) => {
          const selection: SelectedDuel = row.starterIndex === null
            ? { type: "bench", side, playerId: row.entry.player.id }
            : { type: "starter", index: row.starterIndex };
          const leg = featuredOverLeg(league, row.entry, opponentAbbr, atHome);
          return (
            <StarterRow
              key={row.key}
              league={league}
              entry={row.entry}
              position={row.position}
              atHome={atHome}
              spotlight={selected !== null && sameDuel(selected, selection)}
              hovered={row.starterIndex !== null && hovered?.side === side && hovered.index === row.starterIndex}
              saved={leg !== null && legs.some((item) => item.id === leg.id)}
              onSelect={() => onSelect(selection)}
              onHover={(active) => onHover(row.starterIndex !== null && active ? { side, index: row.starterIndex } : null)}
              onToggle={() => leg && toggle(leg)}
            />
          );
        })}
      </ol>
    </section>
  );
}

function RotationButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex-1 rounded-full px-2 py-0.5 font-mono text-[10px] transition",
        pressed ? "bg-white/10 text-warm" : "text-warm-muted hover:text-warm",
      )}
    >
      {children}
    </button>
  );
}

function StarterRow({
  league,
  entry,
  position,
  atHome,
  spotlight,
  hovered,
  saved,
  onSelect,
  onHover,
  onToggle,
}: {
  league: string;
  entry: RotationPlayer;
  position: Position;
  atHome: boolean;
  spotlight: boolean;
  hovered: boolean;
  saved: boolean;
  onSelect: () => void;
  onHover: (active: boolean) => void;
  onToggle: () => void;
}) {
  const averages = entry.averages.season;
  const prop = entry.featuredProp;
  return (
    <li
      className={cn(
        "rounded-lg border px-2 py-1.5 transition",
        spotlight
          ? atHome
            ? "border-emerald-400/80 bg-emerald-500/10 shadow-[0_0_18px_rgba(16,185,129,0.35)]"
            : "border-amber-400/80 bg-amber-500/10 shadow-[0_0_18px_rgba(245,158,11,0.4)]"
          : hovered
            ? atHome
              ? "border-emerald-400/40 bg-emerald-500/10"
              : "border-amber-400/40 bg-amber-500/10"
            : "border-transparent hover:bg-white/5",
      )}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <div className="flex items-center gap-1.5">
        <button type="button" aria-pressed={spotlight} onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className="size-8" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">{entry.player.name}</span>
        </button>
        <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-warm-muted">{position}</span>
        <Link
          href={routes.player(league, entry.player.id)}
          aria-label={`Research ${entry.player.name}`}
          onClick={(event) => event.stopPropagation()}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-xs text-warm-muted transition hover:bg-white/10 hover:text-warm"
        >
          ↗
        </Link>
      </div>
      <div className="mt-0.5 flex items-center gap-1">
        <button type="button" onClick={onSelect} className="min-w-0 flex-1 whitespace-nowrap text-left font-mono text-[10px] tabular-nums text-warm-muted">
          {formatAverage(averages.pts)}P · {formatAverage(averages.reb)}R · {formatAverage(averages.ast)}A
        </button>
        {prop ? (
          <button
            type="button"
            aria-pressed={saved}
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
            className={cn(
              "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] transition",
              saved ? "border border-amber-400/60 bg-amber-500/15 text-amber-100" : "bg-white/5 text-warm hover:bg-white/10",
            )}
          >
            O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
          </button>
        ) : null}
        {prop ? <GradeBadge grade={prop.grade} /> : null}
        {saved ? <span className="font-mono text-[10px] text-amber-200">✓</span> : null}
      </div>
    </li>
  );
}
