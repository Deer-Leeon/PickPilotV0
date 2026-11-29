"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { GameRoster, RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { routes } from "@/lib/routes";
import { duelStatRows, featuredOverLeg, type SelectedDuel } from "./duel";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

interface CourtDuelOverlayProps {
  league: string;
  selection: SelectedDuel;
  away: GameRoster;
  home: GameRoster;
  onClose: () => void;
}

/** The head-to-head card drawn over the court. A bench pick shows that player alone. */
export function CourtDuelOverlay({ league, selection, away, home, onClose }: CourtDuelOverlayProps) {
  if (selection.type === "bench") {
    const roster = selection.side === "away" ? away : home;
    const entry = roster.bench.find((player) => player.player.id === selection.playerId);
    if (!entry) return null;
    return (
      <div className={cn("pointer-events-none absolute inset-y-0 z-30 flex items-center p-3", selection.side === "away" ? "left-0 w-1/2" : "right-0 w-1/2")}>
        <SoloCard league={league} entry={entry} roster={roster} opponent={selection.side === "away" ? home.team.abbr : away.team.abbr} atHome={selection.side === "home"} onClose={onClose} />
      </div>
    );
  }

  const awayEntry = away.starters[selection.index];
  const homeEntry = home.starters[selection.index];
  const position = POSITIONS[selection.index];
  if (!awayEntry || !homeEntry || !position) return null;
  const rows = duelStatRows(awayEntry.averages.season, homeEntry.averages.season);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-6">
      <div className="animate-rise-in pointer-events-auto relative w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0B0D10] px-6 py-5 shadow-[0_0_80px_rgba(0,0,0,0.65)]">
        <CloseButton onClose={onClose} />
        <div className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] items-center">
          <Portrait league={league} entry={awayEntry} abbr={away.team.abbr} position={position} tone="away" />
          <span className="text-center font-mono text-xs tracking-[0.28em] text-white/70">VS</span>
          <Portrait league={league} entry={homeEntry} abbr={home.team.abbr} position={position} tone="home" />
        </div>
        <div className="mt-5 space-y-2.5">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[3rem_minmax(0,1fr)_2.5rem_minmax(0,1fr)_3rem] items-center gap-2">
              <span className={cn("text-right font-mono text-sm tabular-nums", row.leader === "away" ? "font-semibold text-amber-300" : "text-warm-muted")}>
                {formatAverage(row.away)}
              </span>
              <span className="flex h-2 justify-end overflow-hidden rounded-full bg-white/10">
                <span
                  className={cn("h-full rounded-full", row.leader === "away" ? "bg-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.85)]" : "bg-white/25")}
                  style={{ width: `${row.awayPct}%` }}
                />
              </span>
              <span className="text-center font-mono text-[10px] tracking-[0.14em] text-warm-muted">{row.label}</span>
              <span className="flex h-2 overflow-hidden rounded-full bg-white/10">
                <span
                  className={cn("h-full rounded-full", row.leader === "home" ? "bg-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.85)]" : "bg-white/25")}
                  style={{ width: `${row.homePct}%` }}
                />
              </span>
              <span className={cn("font-mono text-sm tabular-nums", row.leader === "home" ? "font-semibold text-emerald-300" : "text-warm-muted")}>
                {formatAverage(row.home)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-6">
          <PropButton league={league} entry={awayEntry} opponentAbbr={home.team.abbr} atHome={false} />
          <PropButton league={league} entry={homeEntry} opponentAbbr={away.team.abbr} atHome />
        </div>
      </div>
    </div>
  );
}

function SoloCard({
  league,
  entry,
  roster,
  opponent,
  atHome,
  onClose,
}: {
  league: string;
  entry: RotationPlayer;
  roster: GameRoster;
  opponent: string;
  atHome: boolean;
  onClose: () => void;
}) {
  const averages = entry.averages.season;
  return (
    <div className="animate-rise-in pointer-events-auto relative w-full rounded-2xl border border-white/12 bg-[#0B0D10] p-4 shadow-2xl">
      <CloseButton onClose={onClose} />
      <Portrait league={league} entry={entry} abbr={roster.team.abbr} position={entry.player.position} tone={atHome ? "home" : "away"} />
      <p className="mt-3 font-mono text-[11px] tabular-nums text-warm-muted">
        {formatAverage(averages.pts)}P · {formatAverage(averages.reb)}R · {formatAverage(averages.ast)}A
      </p>
      <div className="mt-3">
        <PropButton league={league} entry={entry} opponentAbbr={opponent} atHome={atHome} />
      </div>
    </div>
  );
}

function Portrait({
  league,
  entry,
  abbr,
  position,
  tone,
}: {
  league: string;
  entry: RotationPlayer;
  abbr: string;
  position: string;
  tone: "away" | "home";
}) {
  const away = tone === "away";
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative">
        <span className={cn("absolute inset-2 rounded-full blur-xl", away ? "bg-amber-400/50" : "bg-emerald-400/45")} />
        <PlayerAvatar
          name={entry.player.name}
          headshotKey={entry.player.headshotKey}
          className={cn("relative size-20 border-transparent ring-2", away ? "ring-amber-400" : "ring-emerald-400")}
        />
        <span
          className={cn(
            "absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[10px] ring-1",
            away ? "text-amber-200 ring-amber-400/70" : "text-emerald-200 ring-emerald-400/70",
          )}
        >
          {position}
        </span>
      </div>
      <p className="mt-3 flex max-w-full items-center gap-1 text-base font-semibold text-white">
        <span className="truncate">{entry.player.name}</span>
        <Link href={routes.player(league, entry.player.id)} aria-label={`Research ${entry.player.name}`} className="shrink-0 text-xs text-warm-muted transition hover:text-warm">
          ↗
        </Link>
      </p>
      <p className="font-mono text-[10px] tracking-[0.18em] text-warm-muted">{abbr}</p>
    </div>
  );
}

function PropButton({ league, entry, opponentAbbr, atHome }: { league: string; entry: RotationPlayer; opponentAbbr: string; atHome: boolean }) {
  const { legs, toggle } = useSlip();
  const prop = entry.featuredProp;
  if (!prop) return null;
  const leg = featuredOverLeg(league, entry, opponentAbbr, atHome);
  if (!leg) return null;
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn(
        "mx-auto flex items-center justify-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition",
        saved ? "border-amber-400/60 bg-amber-500/20 text-amber-100" : "border-white/10 bg-white/5 text-warm hover:bg-white/10",
      )}
    >
      O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
      <span className="text-warm-muted">·</span>
      Grade {prop.grade}
      {saved ? <span className="text-amber-200">✓</span> : null}
    </button>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" aria-label="Close" onClick={onClose} className="absolute top-2 right-2 px-1.5 text-sm text-warm-muted transition hover:text-warm">
      ×
    </button>
  );
}
