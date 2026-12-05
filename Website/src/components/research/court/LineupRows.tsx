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
import { duelStatRows } from "@/lib/research/broadcast/duel";
import { featuredOverLeg } from "@/features/slip/featuredOverLeg";

/** One starter against the same position: season bars, plus the featured Over when it exists. */
export function Pairing({
  league,
  position,
  away,
  home,
  awayOpponent,
  homeOpponent,
  stacked = false,
}: {
  league: string;
  position: string;
  away: RotationPlayer;
  home: RotationPlayer;
  awayOpponent: string;
  homeOpponent: string;
  /** Under the court on a phone, where the four-column row is too narrow for a name and a price. */
  stacked?: boolean;
}) {
  const rows = duelStatRows(away.averages.season, home.averages.season);
  return (
    <div className={cn("gap-2 rounded-xl bg-tint px-2 py-2", stacked ? "flex flex-col" : "grid grid-cols-[1.6rem_minmax(0,1fr)_minmax(9rem,1.2fr)_minmax(0,1fr)] items-center")}>
      <span className="text-caption text-fg-muted">{position}</span>
      <PlayerSide league={league} entry={away} opponentAbbr={awayOpponent} atHome={false} stacked={stacked} />
      <div className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[1.75rem_minmax(0,1fr)_1.6rem_minmax(0,1fr)_1.75rem] items-center gap-1">
            <span className={cn("text-right font-mono text-label tabular-nums", row.leader === "away" ? "font-semibold text-away" : "text-fg-muted")}>
              {formatAverage(row.away)}
            </span>
            <span className="flex h-1.5 justify-end overflow-hidden rounded-full bg-control">
              <span
                className={cn("h-full rounded-full", row.leader === "away" ? "bg-away shadow-glow-away" : "bg-control-hover")}
                style={{ width: `${row.awayPct}%` }}
              />
            </span>
            <span className="text-center text-caption text-fg-muted">{row.label}</span>
            <span className="flex h-1.5 overflow-hidden rounded-full bg-control">
              <span
                className={cn("h-full rounded-full", row.leader === "home" ? "bg-good shadow-glow-home" : "bg-control-hover")}
                style={{ width: `${row.homePct}%` }}
              />
            </span>
            <span className={cn("font-mono text-label tabular-nums", row.leader === "home" ? "font-semibold text-good-fg" : "text-fg-muted")}>
              {formatAverage(row.home)}
            </span>
          </div>
        ))}
      </div>
      <PlayerSide league={league} entry={home} opponentAbbr={homeOpponent} atHome stacked={stacked} />
    </div>
  );
}

function PlayerSide({ league, entry, opponentAbbr, atHome, stacked }: { league: string; entry: RotationPlayer; opponentAbbr: string; atHome: boolean; stacked: boolean }) {
  const { legs, toggle } = useSlip();
  const leg = featuredOverLeg(league, entry, opponentAbbr, atHome);
  const saved = leg !== null && legs.some((item) => item.id === leg.id);
  const prop = entry.featuredProp;
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", atHome && "flex-row-reverse text-right")}>
      <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className={cn("size-8", atHome ? "ring-1 ring-good/70" : "ring-1 ring-away/70")} />
      <div className="min-w-0">
        <p className={cn("flex min-w-0 items-center gap-1", atHome && "flex-row-reverse")}>
          <span className={cn("text-body font-medium text-fg", stacked ? "break-words" : "truncate")}>{lastName(entry.player.name)}</span>
          <Link href={routes.player(league, entry.player.id)} aria-label={`Research ${entry.player.name}`} className="shrink-0 text-caption text-fg-muted hover:text-fg">
            ↗
          </Link>
        </p>
        {prop && leg ? (
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggle(leg)}
            className={cn(
              "mt-0.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-caption",
              saved ? "bg-accent-soft text-accent-fg" : "bg-control text-fg",
            )}
          >
            O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
            <GradeBadge grade={prop.grade} />
            {saved ? <span className="text-accent-fg">✓</span> : null}
          </button>
        ) : null}
      </div>
    </div>
  );
}
