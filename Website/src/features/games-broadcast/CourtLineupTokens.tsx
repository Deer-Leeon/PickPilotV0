"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import type { GameRoster } from "@/data/types";
import { cn } from "@/lib/cn";
import { lastName } from "@/lib/format";
import { sameDuel, type SelectedDuel } from "./duel";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

const SPOTS: Record<"away" | "home", { left: string; top: string }[]> = {
  away: [
    { left: "36%", top: "50%" },
    { left: "27%", top: "24%" },
    { left: "27%", top: "76%" },
    { left: "20%", top: "36%" },
    { left: "15%", top: "62%" },
  ],
  home: [
    { left: "64%", top: "50%" },
    { left: "73%", top: "24%" },
    { left: "73%", top: "76%" },
    { left: "80%", top: "36%" },
    { left: "85%", top: "62%" },
  ],
};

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
}

/** The ten starters standing on their halves. A click opens the same duel as the side list. */
export function CourtLineupTokens({ away, home, selected, hovered, onSelect, onHover }: CourtLineupTokensProps) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <SideTokens roster={away} side="away" selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} />
      <SideTokens roster={home} side="home" selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} />
    </div>
  );
}

function SideTokens({
  roster,
  side,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  roster: GameRoster;
  side: "away" | "home";
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
}) {
  return POSITIONS.map((position, index) => {
    const entry = roster.starters[index];
    const spot = SPOTS[side][index];
    if (!entry || !spot) return null;
    const selection: SelectedDuel = { type: "starter", index };
    const active = selected?.type === "starter" && sameDuel(selected, selection);
    const dimmed = selected !== null && !active;
    const lit = hovered?.side === side && hovered.index === index;
    return (
      <button
        key={`${side}-${position}`}
        type="button"
        aria-label={`${entry.player.name}, ${position}`}
        aria-pressed={active}
        onClick={() => onSelect(selection)}
        onMouseEnter={() => onHover({ side, index })}
        onMouseLeave={() => onHover(null)}
        style={{ left: spot.left, top: spot.top }}
        className={cn(
          "pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200",
          dimmed ? "scale-95 opacity-20" : active ? "z-10 scale-105 opacity-100" : "opacity-100",
          lit && !active && "z-10 scale-105",
        )}
      >
        <span className="relative block">
          <PlayerAvatar
            name={entry.player.name}
            headshotKey={entry.player.headshotKey}
            className={cn(
              "size-11 border-2",
              side === "away"
                ? "border-amber-400/80 shadow-[0_0_16px_rgba(245,158,11,0.35)]"
                : "border-emerald-400/80 shadow-[0_0_16px_rgba(16,185,129,0.35)]",
            )}
          />
          <span className="absolute -bottom-1 -left-1 rounded bg-[#0B0D10]/90 px-1 font-mono text-[9px] text-warm">{position}</span>
          {entry.featuredProp ? <GradeBadge grade={entry.featuredProp.grade} className="absolute -bottom-1 -right-2" /> : null}
          <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded bg-[#0B0D10]/90 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-white">{lastName(entry.player.name)}</span>
        </span>
      </button>
    );
  });
}
