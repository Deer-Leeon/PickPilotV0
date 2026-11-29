"use client";

import { useEffect, useRef, useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { BroadcastPropPlayer, CourtZoneId } from "./broadcastProps";
import { zoneTone } from "./SpatialCourt";

const TIE_ORDER = ["atb3", "mid", "paint", "rc3", "lc3"] as const satisfies readonly CourtZoneId[];

const ZONE_NAME: Record<CourtZoneId, string> = {
  atb3: "Above the Break",
  mid: "Mid-Range",
  paint: "Paint",
  rc3: "Right Corner 3",
  lc3: "Left Corner 3",
};

const BAR: Record<NonNullable<ReturnType<typeof zoneTone>>, string> = {
  favorable: "bg-emerald-400",
  neutral: "bg-amber-400",
  tough: "bg-slate-400",
};

const EDGE: Record<NonNullable<ReturnType<typeof zoneTone>>, { label: string; className: string }> = {
  favorable: { label: "EDGE", className: "text-emerald-300" },
  neutral: { label: "NEU", className: "text-amber-300" },
  tough: { label: "TOUGH", className: "text-rose-300/80" },
};

/** The selected player's line, defender, and the five zone shares. */
export function SpatialProfile({
  player,
  players,
  selected,
  hovered,
  onSelect,
  onHover,
  onPick,
  onStep,
}: {
  player: BroadcastPropPlayer;
  players: readonly BroadcastPropPlayer[];
  selected: CourtZoneId | null;
  hovered: CourtZoneId | null;
  onSelect: (zone: CourtZoneId) => void;
  onHover: (zone: CourtZoneId | null) => void;
  onPick: (playerId: string) => void;
  onStep: (delta: number) => void;
}) {
  const prop = player.prop;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const rows = [...player.zones].sort((a, b) => b.share - a.share || TIE_ORDER.indexOf(a.zone) - TIE_ORDER.indexOf(b.zone));
  const active = player.zones.find((zone) => zone.zone === (hovered ?? selected)) ?? highestEdge(player.zones);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="mt-3 flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-11" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1" ref={menuRef}>
            <button type="button" aria-label="Previous player" onClick={() => onStep(-1)} className="px-1 text-warm-muted hover:text-warm">‹</button>
            <div className="relative min-w-0">
              <button
                type="button"
                aria-expanded={open}
                aria-haspopup="listbox"
                onClick={() => setOpen((value) => !value)}
                className="truncate text-sm font-semibold text-white"
              >
                {player.name} ▾
              </button>
              {open ? (
                <ul className="absolute top-full left-0 z-30 mt-1 max-h-72 w-64 overflow-y-auto rounded-lg border border-[#1F2633] bg-[#0B0D10] p-1" role="listbox">
                  {players.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={entry.id === player.id}
                        onClick={() => {
                          onPick(entry.id);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded px-1.5 py-1 text-left",
                          entry.id === player.id ? "bg-amber-500/15" : "hover:bg-white/5",
                        )}
                      >
                        <PlayerAvatar name={entry.name} headshotKey={entry.headshotKey} className="size-7" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs text-white">
                            {entry.name} <span className="text-warm-muted">{entry.position}</span>
                          </span>
                          {entry.prop ? (
                            <span className="block truncate font-mono text-[10px] text-warm-muted">
                              O {entry.prop.line} {STAT_FAMILIES[entry.prop.stat].shortLabel}
                            </span>
                          ) : null}
                        </span>
                        {entry.prop ? <GradeBadge grade={entry.prop.grade} /> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <button type="button" aria-label="Next player" onClick={() => onStep(1)} className="px-1 text-warm-muted hover:text-warm">›</button>
          </div>
          <p className="truncate text-[11px] text-warm-muted">{player.position} · {player.teamAbbr}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {prop ? (
              <span className="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[11px] text-warm">
                O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
                {prop.overPrice !== 0 ? ` · ${formatOdds(prop.overPrice)}` : ""}
              </span>
            ) : null}
            {prop ? <GradeBadge grade={prop.grade} /> : null}
          </div>
        </div>
      </div>
      {player.opponentName || player.opponentDefRank !== null ? (
        <p className="w-fit rounded-full bg-white/5 px-2 py-0.5 font-mono text-[11px] text-warm-muted">
          {player.opponentName ? `vs ${player.opponentName}` : null}
          {player.opponentName && player.opponentDefRank !== null ? " · " : null}
          {player.opponentDefRank !== null ? `${player.opponentAbbr} #${player.opponentDefRank} DEF` : null}
        </p>
      ) : null}
      {player.impactNote ? <p className="w-fit rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-warm">{player.impactNote}</p> : null}
      <div className="divide-y divide-white/[0.06] font-mono text-[11px] tabular-nums">
        <p className="px-1 pb-1.5 text-[10px] tracking-[0.12em] text-warm-muted uppercase">Zone breakdown</p>
        <div className="grid grid-cols-[minmax(0,1fr)_3rem_auto] px-1 py-1.5 text-[10px] tracking-[0.12em] text-warm-muted uppercase">
          <span>Zone</span>
          <span className="text-right">Share</span>
          <span className="text-right">{player.opponentAbbr} DEF</span>
        </div>
        {rows.map((zone) => {
          const tone = zoneTone(zone.oppRank);
          const hot = zone.zone === selected || zone.zone === hovered;
          const edge = tone ? EDGE[tone] : null;
          return (
            <button
              key={zone.zone}
              type="button"
              aria-pressed={zone.zone === selected}
              onMouseEnter={() => onHover(zone.zone)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onSelect(zone.zone)}
              className={cn(
                "grid w-full grid-cols-[minmax(0,1fr)_3rem_auto] items-center gap-2 px-1 py-1.5 text-left text-warm",
                hot && "bg-white/[0.06] text-white",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate">{ZONE_NAME[zone.zone]}</span>
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10">
                  <span className={cn("block h-full", tone ? BAR[tone] : "bg-white/25")} style={{ width: `${Math.min(100, Math.max(0, zone.share))}%` }} />
                </span>
              </span>
              <span className="text-right">{zone.share}%</span>
              <span className="text-right text-warm-muted">
                {zone.oppRank !== null ? `#${zone.oppRank}` : ""}
                {edge ? <span className={cn("ml-1", edge.className)}>{edge.label}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
      {active ? (
        <p className="rounded-lg bg-white/[0.04] px-2 py-1.5 font-mono text-[11px] text-warm">
          {ZONE_NAME[active.zone]}: {active.share}% volume
          {active.oppRank !== null ? ` vs ${player.opponentAbbr} #${active.oppRank} defense` : ""}
        </p>
      ) : null}
    </div>
  );
}

function highestEdge(zones: BroadcastPropPlayer["zones"]) {
  return zones.reduce<(typeof zones)[number] | null>((best, zone) => {
    if (zone.oppRank === null) return best;
    if (!best || best.oppRank === null) return zone;
    if (zone.oppRank > best.oppRank) return zone;
    if (zone.oppRank === best.oppRank && zone.share > best.share) return zone;
    return best;
  }, null);
}
