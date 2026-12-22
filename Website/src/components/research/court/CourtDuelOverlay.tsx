"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { MatchupWash, TeamWash } from "@/components/media/TeamWash";
import type { GameRoster, RotationPlayer } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { withAlpha } from "@/lib/color";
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
  /** The control this card closes. A label, so it works before the page's scripts attach. */
  closeFor: string;
  /** Over the court from a medium page. In the page flow below it on a phone, where half the court is too narrow. */
  placement?: "overlay" | "flow";
  /** Each side's colour, already light enough to read on the card. */
  awayAccent: string;
  homeAccent: string;
}

/** The head-to-head card drawn over the court. A bench pick shows that player alone. */
export function CourtDuelOverlay({ league, selection, away, home, playerHref, closeFor, placement = "overlay", awayAccent, homeAccent }: CourtDuelOverlayProps) {
  const flow = placement === "flow";
  if (selection.type === "bench") {
    const roster = selection.side === "away" ? away : home;
    const entry = roster.bench.find((player) => player.player.id === selection.playerId);
    if (!entry) return null;
    return (
      <div
        data-duel-card=""
        className={flow ? "relative w-full" : cn("pointer-events-none absolute inset-y-0 z-50 flex items-center p-3", selection.side === "away" ? "left-0 w-1/2" : "right-0 w-1/2")}
      >
        <SoloCard league={league} href={playerHref(entry.player.id)} entry={entry} roster={roster} opponent={selection.side === "away" ? home.team.abbr : away.team.abbr} atHome={selection.side === "home"} closeFor={closeFor} accent={selection.side === "away" ? awayAccent : homeAccent} />
      </div>
    );
  }

  const awayEntry = away.starters[selection.index];
  const homeEntry = home.starters[selection.index];
  const position = POSITIONS[selection.index];
  if (!awayEntry || !homeEntry || !position) return null;
  const awayGames = awayEntry.samples.season.games;
  const homeGames = homeEntry.samples.season.games;
  const compared = awayGames > 0 && homeGames > 0;
  const rows = duelStatRows(awayEntry.averages.season, homeEntry.averages.season);

  return (
    <div data-duel-card="" className={flow ? "relative w-full" : "pointer-events-none absolute inset-0 z-50 flex items-center justify-center px-6"}>
      <div className="animate-rise-in pointer-events-auto relative z-0 w-full max-w-2xl overflow-hidden rounded-2xl bg-inset px-6 py-5 shadow-overlay">
        <MatchupWash away={away.team.color} home={home.team.color} />
        <CloseControl closeFor={closeFor} />
        <div className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] items-center">
          <Portrait href={playerHref(awayEntry.player.id)} entry={awayEntry} abbr={away.team.abbr} position={position} color={away.team.color} accent={awayAccent} />
          <span className="text-center text-label text-fg-soft">vs</span>
          <Portrait href={playerHref(homeEntry.player.id)} entry={homeEntry} abbr={home.team.abbr} position={position} color={home.team.color} accent={homeAccent} />
        </div>
        <div className="mt-5 space-y-2.5">
          {rows.map((row) => {
            const leader = compared ? row.leader : "none";
            return (
            <div key={row.label} className="grid grid-cols-[minmax(3rem,auto)_minmax(0,1fr)_2.5rem_minmax(0,1fr)_minmax(3rem,auto)] items-center gap-2">
              <Average games={awayGames} value={row.away} leader={leader === "away"} align="end" accent={awayAccent} />
              <Meter pct={compared ? row.awayPct : 0} color={away.team.color} accent={awayAccent} leader={leader === "away"} align="end" />
              <span className="text-center text-caption text-fg-muted">{row.label}</span>
              <Meter pct={compared ? row.homePct : 0} color={home.team.color} accent={homeAccent} leader={leader === "home"} align="start" />
              <Average games={homeGames} value={row.home} leader={leader === "home"} align="start" accent={homeAccent} />
            </div>
            );
          })}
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
  closeFor,
  accent,
}: {
  league: string;
  href: string;
  entry: RotationPlayer;
  roster: GameRoster;
  opponent: string;
  atHome: boolean;
  closeFor: string;
  accent: string;
}) {
  const averages = entry.averages.season;
  const games = entry.samples.season.games;
  return (
    <div className="animate-rise-in pointer-events-auto relative z-0 w-full overflow-hidden rounded-2xl bg-inset p-4 shadow-2xl">
      <TeamWash color={roster.team.color} />
      <CloseControl closeFor={closeFor} />
      <Portrait href={href} entry={entry} abbr={roster.team.abbr} position={entry.player.position} color={roster.team.color} accent={accent} />
      <p className="mt-3 font-mono text-label tabular-nums text-fg-muted">
        {games > 0 ? `${formatAverage(averages.pts)}P · ${formatAverage(averages.reb)}R · ${formatAverage(averages.ast)}A` : "No games"}
      </p>
      <div className="mt-3">
        <PropButton league={league} entry={entry} opponentAbbr={opponent} atHome={atHome} />
      </div>
    </div>
  );
}

function Average({ games, value, leader, align, accent }: { games: number; value: number; leader: boolean; align: "start" | "end"; accent: string }) {
  if (games === 0) return <span className={cn("text-caption text-fg-muted", align === "end" && "text-right")}>No games</span>;
  return (
    <span
      className={cn("font-mono text-body tabular-nums", align === "end" && "text-right", leader ? "font-semibold" : "text-fg-muted")}
      style={leader ? { color: accent } : undefined}
    >
      {formatAverage(value)}
    </span>
  );
}

/** One side of a stat. The leader is the team's colour; the other side keeps the same hue, quieter. */
function Meter({ pct, color, accent, leader, align }: { pct: number; color: string; accent: string; leader: boolean; align: "start" | "end" }) {
  return (
    <span className={cn("flex h-2 overflow-hidden rounded-full bg-control", align === "end" && "justify-end")}>
      <span
        className="h-full rounded-full"
        style={{
          width: `${pct}%`,
          backgroundColor: leader ? accent : withAlpha(color, 0.45),
          boxShadow: leader ? `0 0 12px ${withAlpha(color, 0.55)}` : undefined,
        }}
      />
    </span>
  );
}

function Portrait({
  href,
  entry,
  abbr,
  position,
  color,
  accent,
}: {
  href: string;
  entry: RotationPlayer;
  abbr: string;
  position: string;
  color: string;
  accent: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative">
        <span className="absolute inset-2 rounded-full blur-xl" style={{ backgroundColor: withAlpha(color, 0.55) }} />
        <PlayerAvatar
          name={entry.player.name}
          headshotKey={entry.player.headshotKey}
          className="relative size-20 border-transparent"
          style={{ boxShadow: `0 0 0 2px ${accent}, 0 0 18px ${withAlpha(color, 0.7)}` }}
        />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-inset px-1.5 py-0.5 text-caption" style={{ color: accent }}>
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

function CloseControl({ closeFor }: { closeFor: string }) {
  return (
    <label htmlFor={closeFor} aria-label="Close" className="absolute top-2 right-2 cursor-pointer px-1.5 text-body text-fg-muted transition hover:text-fg">
      ×
    </label>
  );
}
