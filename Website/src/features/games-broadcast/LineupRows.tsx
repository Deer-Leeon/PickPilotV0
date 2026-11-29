"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import type { RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage, lastName } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { routes } from "@/lib/routes";
import { duelStatRows, featuredOverLeg } from "./duel";

/** One starter against the same position: season bars, plus the featured Over when it exists. */
export function Pairing({
  league,
  position,
  away,
  home,
  awayOpponent,
  homeOpponent,
}: {
  league: string;
  position: string;
  away: RotationPlayer;
  home: RotationPlayer;
  awayOpponent: string;
  homeOpponent: string;
}) {
  const rows = duelStatRows(away.averages.season, home.averages.season);
  return (
    <div className="grid grid-cols-[1.6rem_minmax(0,1fr)_minmax(9rem,1.2fr)_minmax(0,1fr)] items-center gap-2 rounded-xl bg-white/[0.03] px-2 py-2">
      <span className="font-mono text-[10px] tracking-wide text-fg-muted">{position}</span>
      <PlayerSide league={league} entry={away} opponentAbbr={awayOpponent} atHome={false} />
      <div className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[1.75rem_minmax(0,1fr)_1.6rem_minmax(0,1fr)_1.75rem] items-center gap-1">
            <span className={cn("text-right font-mono text-[11px] tabular-nums", row.leader === "away" ? "font-semibold text-amber-300" : "text-fg-muted")}>
              {formatAverage(row.away)}
            </span>
            <span className="flex h-1.5 justify-end overflow-hidden rounded-full bg-white/10">
              <span
                className={cn("h-full rounded-full", row.leader === "away" ? "bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.75)]" : "bg-white/20")}
                style={{ width: `${row.awayPct}%` }}
              />
            </span>
            <span className="text-center font-mono text-[9px] tracking-[0.12em] text-fg-muted">{row.label}</span>
            <span className="flex h-1.5 overflow-hidden rounded-full bg-white/10">
              <span
                className={cn("h-full rounded-full", row.leader === "home" ? "bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]" : "bg-white/20")}
                style={{ width: `${row.homePct}%` }}
              />
            </span>
            <span className={cn("font-mono text-[11px] tabular-nums", row.leader === "home" ? "font-semibold text-emerald-300" : "text-fg-muted")}>
              {formatAverage(row.home)}
            </span>
          </div>
        ))}
      </div>
      <PlayerSide league={league} entry={home} opponentAbbr={homeOpponent} atHome />
    </div>
  );
}

function PlayerSide({ league, entry, opponentAbbr, atHome }: { league: string; entry: RotationPlayer; opponentAbbr: string; atHome: boolean }) {
  const { legs, toggle } = useSlip();
  const leg = featuredOverLeg(league, entry, opponentAbbr, atHome);
  const saved = leg !== null && legs.some((item) => item.id === leg.id);
  const prop = entry.featuredProp;
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", atHome && "flex-row-reverse text-right")}>
      <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className={cn("size-8", atHome ? "ring-1 ring-emerald-400/70" : "ring-1 ring-amber-400/70")} />
      <div className="min-w-0">
        <p className={cn("flex min-w-0 items-center gap-1", atHome && "flex-row-reverse")}>
          <span className="truncate text-sm font-medium text-white">{lastName(entry.player.name)}</span>
          <Link href={routes.player(league, entry.player.id)} aria-label={`Research ${entry.player.name}`} className="shrink-0 text-[10px] text-fg-muted hover:text-warm">
            ↗
          </Link>
        </p>
        {prop && leg ? (
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggle(leg)}
            className={cn(
              "mt-0.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[10px]",
              saved ? "bg-amber-500/20 text-amber-100" : "bg-white/10 text-warm",
            )}
          >
            O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
            <GradeBadge grade={prop.grade} />
            {saved ? <span className="text-amber-200">✓</span> : null}
          </button>
        ) : null}
      </div>
    </div>
  );
}
