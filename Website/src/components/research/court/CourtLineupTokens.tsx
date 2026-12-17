"use client";

import type { CSSProperties } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import type { GameRoster } from "@/data/types";
import { cn } from "@/lib/cn";
import { withAlpha } from "@/lib/color";
import { lastName } from "@/lib/format";
import { COURT_SPOTS } from "@/lib/research/broadcast/courtSpots";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { sameDuel, type SelectedDuel } from "@/lib/research/broadcast/duel";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

export interface CourtHover {
  side: "away" | "home";
  index: number;
}

interface CourtLineupTokensProps {
  away: GameRoster;
  home: GameRoster;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  /** The duel each starter opens. The same id closes that duel from the card. */
  duelId?: (index: number) => string;
  /** Headshots only, for a court too small to tap: a list beside it opens the duels. */
  still?: boolean;
}

/**
 * The ten starters standing on their halves. A click opens the same duel as
 * the side list. The tokens grow with the court in the steps `courtSpots`
 * checks for overlaps; the court is the container they ask.
 */
export function CourtLineupTokens({ away, home, selected, hovered, onSelect, onHover, duelId, still = false }: CourtLineupTokensProps) {
  if (still) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <StillTokens roster={away} side="away" selected={selected} />
        <StillTokens roster={home} side="home" selected={selected} />
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 z-40">
      <SideTokens roster={away} side="away" selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} duelId={duelId} />
      <SideTokens roster={home} side="home" selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} duelId={duelId} />
    </div>
  );
}

/** A second click on the open duel closes it. The first click is the label's own check. */
function closeOpenDuel(event: { preventDefault: () => void }, id: string) {
  const input = document.getElementById(id);
  if (!(input instanceof HTMLInputElement) || !input.checked) return;
  event.preventDefault();
  input.closest("[data-court]")?.querySelector<HTMLInputElement>("input[data-court-clear]")?.click();
}

/** The team-coloured ring and glow round a headshot on the court. */
function teamRing(roster: GameRoster): CSSProperties {
  return { borderColor: withAlpha(roster.team.color, 0.8), boxShadow: `0 0 12px ${withAlpha(roster.team.color, 0.7)}` };
}

function StillTokens({ roster, side, selected }: { roster: GameRoster; side: "away" | "home"; selected: SelectedDuel | null }) {
  const ring = teamRing(roster);
  return POSITIONS.map((position, index) => {
    const entry = roster.starters[index];
    const spot = COURT_SPOTS[side][index];
    if (!entry || !spot) return null;
    const dimmed = selected !== null && !(selected.type === "starter" && selected.index === index);
    return (
      <span
        key={`${side}-${position}`}
        className={cn("absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200", dimmed && "opacity-20")}
        style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
      >
        <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className="size-7 border-2" style={ring} />
      </span>
    );
  });
}

function SideTokens({
  roster,
  side,
  selected,
  hovered,
  onSelect,
  onHover,
  duelId,
}: {
  roster: GameRoster;
  side: "away" | "home";
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  duelId?: (index: number) => string;
}) {
  const ring = teamRing(roster);
  return POSITIONS.map((position, index) => {
    const entry = roster.starters[index];
    const spot = COURT_SPOTS[side][index];
    if (!entry || !spot) return null;
    const selection: SelectedDuel = { type: "starter", index };
    const active = selected?.type === "starter" && sameDuel(selected, selection);
    const lit = hovered?.side === side && hovered.index === index;
    const id = duelId?.(index);
    const token = (
      <>
        <span className="relative block">
          <PlayerAvatar
            name={entry.player.name}
            headshotKey={entry.player.headshotKey}
            className="court-head size-7 border-2 transition-transform duration-200 @md:size-9 @2xl:size-11 motion-reduce:transition-none"
            style={ring}
          />
          <span className="absolute -bottom-1 -left-1 hidden rounded bg-inset/90 px-1 text-caption text-fg @md:block">{position}</span>
          {entry.featuredProp?.grade ? <GradeBadge grade={entry.featuredProp.grade} className="absolute -bottom-1 -right-1 @md:-right-2" /> : null}
          <span className="absolute top-full left-1/2 mt-0.5 hidden max-w-15 -translate-x-1/2 truncate rounded bg-inset/90 px-1.5 py-px text-caption font-medium whitespace-nowrap text-fg @md:block @2xl:mt-1 @2xl:max-w-22 @2xl:px-2 @2xl:py-0.5 @2xl:text-label">
            {lastName(entry.player.name)}
          </span>
        </span>
      </>
    );
    const place = {
      onMouseEnter: () => onHover({ side, index }),
      onMouseLeave: () => onHover(null),
      style: { left: `${spot.x * 100}%`, top: `${spot.y * 100}%` },
      className: cn(
        "court-token pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer p-2 transition-all duration-200",
        lit && !active && "z-10",
      ),
    };
    if (!id) {
      return (
        <button
          key={`${side}-${position}`}
          {...flashKey(standOutTargets.player(entry.player.id))}
          type="button"
          aria-label={`${entry.player.name}, ${position}`}
          aria-pressed={active}
          onClick={() => onSelect(selection)}
          {...place}
        >
          {token}
        </button>
      );
    }
    return (
      <label
        key={`${side}-${position}`}
        {...flashKey(standOutTargets.player(entry.player.id))}
        htmlFor={id}
        aria-label={`${entry.player.name}, ${position}`}
        data-duel={String(index)}
        onClick={(event) => closeOpenDuel(event, id)}
        {...place}
      >
        {token}
      </label>
    );
  });
}
