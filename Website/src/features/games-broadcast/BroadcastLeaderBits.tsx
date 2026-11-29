"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { LeaderRow } from "@/data/types";
import { leaderLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage, formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { formatEdgeDelta, leaderWindowEdge, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { routes } from "@/lib/routes";

/** A 28px headshot or team logo that stays inside its frame. */
export function LeaderMark({ row }: { row: LeaderRow }) {
  return (
    <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-white/10">
      {row.kind === "player" ? (
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-full! border-0!" />
      ) : (
        <TeamLogo team={row.team} className="size-full! rounded-full! border-0! p-0.5!" />
      )}
    </span>
  );
}

/** The last five results already stored on the row. */
export function LeaderStreak({ results }: { results: readonly boolean[] }) {
  const hits = results.filter(Boolean).length;
  return (
    <span role="img" aria-label={`${hits} of the last ${results.length} hit`} className="flex items-center gap-0.5">
      {results.map((hit, index) => (
        <span key={index} className={cn("h-3 w-1.5 rounded-sm", hit ? "bg-emerald-400" : "bg-red-500/70")} />
      ))}
    </span>
  );
}

/** "NYK · SF" for a player, the matchup for a spread. A game total's name is already the matchup. */
export function leaderBadge(row: LeaderRow): string | null {
  if (row.kind === "player" && row.position) return `${row.team.abbr} · ${row.position}`;
  if (row.matchupLabel === "Game total") return null;
  return row.matchupLabel;
}

export function leaderResearchHref(league: string, row: LeaderRow): string {
  return row.target.kind === "player"
    ? `${routes.broadcastPlayers(league)}?view=studio&player=${row.target.playerId}`
    : routes.broadcastMatchup(league, row.target.gameId);
}

/** The window mean and how far it sits from the line. */
export function LeaderEdge({ row, window }: { row: LeaderRow; window: LeaderWindow }) {
  const edge = leaderWindowEdge(row, window);
  if (!edge) return null;
  return (
    <span className="font-mono text-[11px] tabular-nums text-warm-muted">
      {formatAverage(edge.average)} AVG{" "}
      <span className={edge.delta > 0 ? "text-emerald-400" : edge.delta < 0 ? "text-red-400/80" : "text-warm-muted"}>{formatEdgeDelta(edge.delta)}</span>
    </span>
  );
}

export function LeaderRate({ row, window }: { row: LeaderRow; window: LeaderWindow }) {
  const record = leaderWindowRecord(row, window);
  if (!record) return null;
  const rate = record.hits / record.sample;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full bg-emerald-400" style={{ width: `${rate * 100}%` }} />
      </span>
      <span className="font-mono text-[11px] tabular-nums text-white">{formatPercent(rate)} · {record.hits}/{record.sample}</span>
    </span>
  );
}

/** The same leg id the rest of the app saves. A price of 0 is not posted. */
export function LeaderSlipButton({ league, row, variant }: { league: string; row: LeaderRow; variant: "price" | "line" }) {
  const { legs, toggle } = useSlip();
  if (row.price === 0) return null;
  const leg = leaderLeg(league, row);
  const saved = legs.some((item) => item.id === leg.id);
  const label = variant === "price"
    ? `${formatOdds(row.price)} ${row.book}`
    : `${row.slipShort} ${formatOdds(row.price)} ${row.book}`;
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={(event) => {
        event.stopPropagation();
        toggle(leg);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border px-2 py-1 font-mono text-[10px] font-semibold whitespace-nowrap tabular-nums",
        variant === "line" && "w-[118px]",
        saved ? "border-amber-400 bg-amber-400 text-black" : "border-[#1F2633] bg-white/5 text-warm",
      )}
    >
      {label}{saved ? " ✓" : ""}
    </button>
  );
}

export function LeaderOpen({ league, row }: { league: string; row: LeaderRow }) {
  const href = leaderResearchHref(league, row);
  const label = row.target.kind === "player" ? `Open ${row.name} in Prop Studio` : `Open ${row.name} on the matchup`;
  return (
    <Link href={href} aria-label={label} className="px-1 text-warm-muted hover:text-warm">
      ↗
    </Link>
  );
}
