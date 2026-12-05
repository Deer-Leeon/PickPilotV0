"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { GradeBadge } from "@/components/ui/Badge";
import type { GameRoster, Position, RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { Rotation } from "@/lib/routes";
import type { CourtHover } from "./CourtLineupTokens";
import { sameDuel, type SelectedDuel } from "@/lib/research/broadcast/duel";
import { featuredOverLeg } from "@/features/slip/featuredOverLeg";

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
  rotation: Rotation;
  /** Where a player's research link goes. */
  playerHref: (playerId: string) => string;
}

interface StripRow {
  key: string;
  entry: RotationPlayer;
  position: Position;
  starterIndex: number | null;
}

/** One side's starters, or its full rotation. The row opens the court spotlight. The prop chip saves the Over. */
export function StarterStrip({ league, roster, opponentAbbr, atHome, selected, hovered, onSelect, onHover, onOpenLineup, rotation, playerHref }: StarterStripProps) {
  const { legs, toggle } = useSlip();
  const side = atHome ? "home" : "away";
  const starters: StripRow[] = POSITIONS.flatMap((position, index) => {
    const entry = roster.starters[index];
    return entry ? [{ key: position, entry, position, starterIndex: index }] : [];
  });
  const rows: StripRow[] = rotation === "full"
    ? [...starters, ...roster.bench.map((entry) => ({ key: entry.player.id, entry, position: entry.player.position, starterIndex: null }))]
    : starters;

  return (
    <section className="flex flex-col rounded-xl bg-panel/85 p-3 @5xl:h-full @5xl:min-h-0">
      <header {...flashKey(standOutTargets.team(roster.team.id))} className="mb-2 shrink-0 px-1">
        <button type="button" onClick={onOpenLineup} data-open-lineup="" aria-label={`Compare ${roster.team.nickname} starters`} className="flex items-center gap-2 text-left">
          <TeamLogo team={roster.team} className="size-6" />
          <h2 className="text-label font-semibold text-fg">{roster.team.nickname}</h2>
        </button>
      </header>
      <ol className="space-y-1.5 @5xl:min-h-0 @5xl:flex-1 @5xl:overflow-y-auto">
        {rows.map((row) => {
          const selection: SelectedDuel = row.starterIndex === null
            ? { type: "bench", side, playerId: row.entry.player.id }
            : { type: "starter", index: row.starterIndex };
          const leg = featuredOverLeg(league, row.entry, opponentAbbr, atHome);
          return (
            <StarterRow
              key={row.key}
              href={playerHref(row.entry.player.id)}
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

function StarterRow({
  href,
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
  href: string;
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
      {...flashKey(standOutTargets.player(entry.player.id))}
      className={cn(
        "rounded-lg border px-2 py-1.5 transition",
        spotlight
          ? atHome
            ? "border-good/80 bg-good/15 shadow-glow-home"
            : "border-away/80 bg-away/15 shadow-glow-away"
          : hovered
            ? atHome
              ? "border-transparent bg-good/15"
              : "border-transparent bg-away/15"
            : "border-transparent hover:bg-tint",
      )}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <div className="flex items-center gap-1.5">
        <button type="button" aria-pressed={spotlight} onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className="size-8" />
          <span className="min-w-0 flex-1 truncate text-body font-medium text-fg">{entry.player.name}</span>
        </button>
        <span className="shrink-0 rounded bg-tint px-1.5 py-0.5 text-caption text-fg-muted">{position}</span>
        <Link
          href={href}
          aria-label={`Research ${entry.player.name}`}
          onClick={(event) => event.stopPropagation()}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-label text-fg-muted transition hover:bg-control hover:text-fg"
        >
          ↗
        </Link>
      </div>
      <div className="mt-0.5 flex items-center gap-1">
        <button type="button" onClick={onSelect} className="min-w-0 flex-1 whitespace-nowrap text-left font-mono text-caption tabular-nums text-fg-muted">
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
              "shrink-0 rounded px-1.5 py-0.5 font-mono text-caption transition",
              saved ? "bg-accent-soft text-accent-fg" : "bg-tint text-fg hover:bg-control",
            )}
          >
            O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
          </button>
        ) : null}
        {prop ? <GradeBadge grade={prop.grade} /> : null}
        {saved ? <span className="text-caption text-accent-fg">✓</span> : null}
      </div>
    </li>
  );
}
