"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { PriceButton } from "@/components/research/PriceButton";
import type { LeaderRow } from "@/data/types";
import { leaderLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage, formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { formatEdgeDelta, leaderWindowEdge, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { routes } from "@/lib/routes";
import { BROADCAST_ODDS } from "../shared/broadcastOdds";
import { useBroadcastPalette, withBroadcastPalette } from "../shell/broadcastPalette";
import { useBroadcastMatchupHref } from "../useBroadcastMatchupHref";

/** A 28px headshot or team logo that stays inside its frame. */
export function LeaderMark({ row }: { row: LeaderRow }) {
  return (
    <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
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
        <span key={index} className={cn("h-3 w-1.5 rounded-sm", hit ? "bg-good" : "bg-bad/70")} />
      ))}
    </span>
  );
}

/** "NYK · SF" beside a player's name. A team line's matchup has a cell of its own. */
export function leaderBadge(row: LeaderRow): string | null {
  return row.kind === "player" && row.position ? `${row.team.abbr} · ${row.position}` : null;
}

/** Where a leader row's research link goes: the player, or the game on the section the reader last left it. */
export function useLeaderResearchHref(league: string) {
  const matchupHref = useBroadcastMatchupHref(league);
  const { palette } = useBroadcastPalette();
  return (row: LeaderRow): string =>
    row.target.kind === "player"
      ? withBroadcastPalette(routes.broadcastPlayers(league, { playerId: row.target.playerId }), palette)
      : matchupHref(row.target.gameId);
}

/** The window mean and how far it sits from the line. */
export function LeaderEdge({ row, window }: { row: LeaderRow; window: LeaderWindow }) {
  const edge = leaderWindowEdge(row, window);
  if (!edge) return null;
  return (
    <span className="font-mono text-label tabular-nums text-fg-muted">
      {formatAverage(edge.average)} avg{" "}
      <span className={edge.delta > 0 ? "text-good" : edge.delta < 0 ? "text-bad-fg" : "text-fg-muted"}>{formatEdgeDelta(edge.delta)}</span>
    </span>
  );
}

export function LeaderRate({ row, window }: { row: LeaderRow; window: LeaderWindow }) {
  const record = leaderWindowRecord(row, window);
  if (!record) return null;
  const rate = record.hits / record.sample;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-control">
        <span className="block h-full rounded-full bg-good" style={{ width: `${rate * 100}%` }} />
      </span>
      <span className="font-mono text-label tabular-nums text-fg">{formatPercent(rate)} · {record.hits}/{record.sample}</span>
    </span>
  );
}

/** The price and its book, which saves the pick under the same leg id the rest of the app uses. A price of 0 is not posted. */
export function LeaderPrice({ league, row }: { league: string; row: LeaderRow }) {
  const { legs, toggle } = useSlip();
  if (row.price === 0) return null;
  const leg = leaderLeg(league, row);
  return (
    <PriceButton
      saved={legs.some((item) => item.id === leg.id)}
      onToggle={() => toggle(leg)}
      label={`${row.name} ${row.propLabel} at ${formatOdds(row.price)} ${row.book}`}
      rest={BROADCAST_ODDS.rest}
      className={cn(BROADCAST_ODDS.tile, "py-1")}
    >
      <span>{formatOdds(row.price)}</span>
      <BookBadge book={row.book} />
    </PriceButton>
  );
}
