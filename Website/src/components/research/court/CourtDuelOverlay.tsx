"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { GameRoster, RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage } from "@/lib/format";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { duelStatRows, type SelectedDuel } from "@/lib/research/broadcast/duel";
import { featuredOverLeg } from "@/features/slip/featuredOverLeg";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

interface CourtDuelOverlayProps {
  league: string;
  selection: SelectedDuel;
  away: GameRoster;
  home: GameRoster;
  /** Where a player's Research action goes. */
  playerHref: (playerId: string) => string;
  onClose: () => void;
  /** Over the court from a medium page. In the page flow below it on a phone, where half the court is too narrow. */
  placement?: "overlay" | "flow";
}

/** The head-to-head card drawn over the court. A bench pick shows that player alone. */
export function CourtDuelOverlay({ league, selection, away, home, playerHref, onClose, placement = "overlay" }: CourtDuelOverlayProps) {
  const flow = placement === "flow";
  if (selection.type === "bench") {
    const roster = selection.side === "away" ? away : home;
    const entry = roster.bench.find((player) => player.player.id === selection.playerId);
    if (!entry) return null;
    return (
      <div
        data-duel-card=""
        className={flow ? "relative w-full" : cn("pointer-events-none absolute inset-y-0 z-30 flex items-center p-3", selection.side === "away" ? "left-0 w-1/2" : "right-0 w-1/2")}
      >
        <SoloCard league={league} href={playerHref(entry.player.id)} entry={entry} roster={roster} opponent={selection.side === "away" ? home.team.abbr : away.team.abbr} atHome={selection.side === "home"} onClose={onClose} />
      </div>
    );
  }

  const awayEntry = away.starters[selection.index];
  const homeEntry = home.starters[selection.index];
  const position = POSITIONS[selection.index];
  if (!awayEntry || !homeEntry || !position) return null;
  const rows = duelStatRows(awayEntry.averages.season, homeEntry.averages.season);

  return (
    <div data-duel-card="" className={flow ? "relative w-full" : "pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-6"}>
      <div className="animate-rise-in pointer-events-auto relative w-full max-w-2xl rounded-2xl bg-inset px-6 py-5 shadow-overlay">
        <CloseButton onClose={onClose} />
        <div className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] items-center">
          <Portrait href={playerHref(awayEntry.player.id)} entry={awayEntry} abbr={away.team.abbr} position={position} tone="away" />
          <span className="text-center text-label text-fg-soft">vs</span>
          <Portrait href={playerHref(homeEntry.player.id)} entry={homeEntry} abbr={home.team.abbr} position={position} tone="home" />
        </div>
        <div className="mt-5 space-y-2.5">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[3rem_minmax(0,1fr)_2.5rem_minmax(0,1fr)_3rem] items-center gap-2">
              <span className={cn("text-right font-mono text-body tabular-nums", row.leader === "away" ? "font-semibold text-away" : "text-fg-muted")}>
                {formatAverage(row.away)}
              </span>
              <span className="flex h-2 justify-end overflow-hidden rounded-full bg-control">
                <span
                  className={cn("h-full rounded-full", row.leader === "away" ? "bg-away shadow-glow-away" : "bg-control-hover")}
                  style={{ width: `${row.awayPct}%` }}
                />
              </span>
              <span className="text-center text-caption text-fg-muted">{row.label}</span>
              <span className="flex h-2 overflow-hidden rounded-full bg-control">
                <span
                  className={cn("h-full rounded-full", row.leader === "home" ? "bg-good shadow-glow-home" : "bg-control-hover")}
                  style={{ width: `${row.homePct}%` }}
                />
              </span>
              <span className={cn("font-mono text-body tabular-nums", row.leader === "home" ? "font-semibold text-good-fg" : "text-fg-muted")}>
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
  href,
  entry,
  roster,
  opponent,
  atHome,
  onClose,
}: {
  league: string;
  href: string;
  entry: RotationPlayer;
  roster: GameRoster;
  opponent: string;
  atHome: boolean;
  onClose: () => void;
}) {
  const averages = entry.averages.season;
  return (
    <div className="animate-rise-in pointer-events-auto relative w-full rounded-2xl bg-inset p-4 shadow-2xl">
      <CloseButton onClose={onClose} />
      <Portrait href={href} entry={entry} abbr={roster.team.abbr} position={entry.player.position} tone={atHome ? "home" : "away"} />
      <p className="mt-3 font-mono text-label tabular-nums text-fg-muted">
        {formatAverage(averages.pts)}P · {formatAverage(averages.reb)}R · {formatAverage(averages.ast)}A
      </p>
      <div className="mt-3">
        <PropButton league={league} entry={entry} opponentAbbr={opponent} atHome={atHome} />
      </div>
    </div>
  );
}

function Portrait({
  href,
  entry,
  abbr,
  position,
  tone,
}: {
  href: string;
  entry: RotationPlayer;
  abbr: string;
  position: string;
  tone: "away" | "home";
}) {
  const away = tone === "away";
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative">
        <span className={cn("absolute inset-2 rounded-full blur-xl", away ? "bg-away/50" : "bg-good/45")} />
        <PlayerAvatar
          name={entry.player.name}
          headshotKey={entry.player.headshotKey}
          className={cn("relative size-20 border-transparent ring-2", away ? "ring-away" : "ring-good")}
        />
        <span
          className={cn(
            "absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-inset px-1.5 py-0.5 text-caption",
            away ? "text-away" : "text-good-pale",
          )}
        >
          {position}
        </span>
      </div>
      <p className="mt-3 max-w-full text-name font-semibold text-fg">{entry.player.name}</p>
      <p className="text-caption text-fg-muted">{abbr}</p>
      <Link
        href={href}
        aria-label={`Research ${entry.player.name}`}
        className="mt-2 rounded-full bg-tint px-3 py-1 text-label font-medium text-fg transition hover:bg-control"
      >
        Research player →
      </Link>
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
        "mx-auto flex items-center justify-center gap-1.5 rounded-full px-3 py-1 font-mono text-label transition",
        saved ? "bg-accent-soft text-accent-fg" : "bg-tint text-fg hover:bg-control",
      )}
    >
      O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
      <span className="text-fg-muted">·</span>
      Grade {prop.grade}
      {saved ? <span className="text-accent-fg">✓</span> : null}
    </button>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" aria-label="Close" onClick={onClose} className="absolute top-2 right-2 px-1.5 text-body text-fg-muted transition hover:text-fg">
      ×
    </button>
  );
}
