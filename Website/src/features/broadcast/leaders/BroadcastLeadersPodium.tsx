"use client";

import Link from "next/link";
import { GradeBadge } from "@/components/ui/Badge";
import type { LeaderRow } from "@/data/types";
import { formatPercent } from "@/lib/format";
import { leaderWindowRecord, type LeaderWindow, type RankedLeader } from "@/lib/research/leaders";
import { LeaderEdge, LeaderMark, LeaderPrice, LeaderStreak, useLeaderResearchHref } from "./BroadcastLeaderBits";

/** The first three rows of the filtered board. */
export function BroadcastLeadersPodium({ league, leaders, window }: { league: string; leaders: readonly RankedLeader[]; window: LeaderWindow }) {
  const top = leaders.slice(0, 3);
  if (top.length === 0) return null;
  return (
    <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3">
      {top.map(({ rank, row }) => (
        <PodiumCard key={row.id} league={league} rank={rank} row={row} window={window} />
      ))}
    </div>
  );
}

function PodiumCard({ league, rank, row, window }: { league: string; rank: number; row: LeaderRow; window: LeaderWindow }) {
  const record = leaderWindowRecord(row, window);
  const rate = record && record.sample > 0 ? record.hits / record.sample : null;
  const href = useLeaderResearchHref(league)(row);
  return (
    <article className="relative cursor-pointer rounded-lg bg-card p-3 transition-colors hover:bg-raised">
      <Link href={href} aria-label={`Research ${row.name}`} className="absolute inset-0 rounded-lg" />
      <div className="pointer-events-none relative flex items-start justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-caption font-semibold text-accent-fg">#{rank}</span>
          <span className="text-caption text-fg-muted">↗</span>
        </span>
        {row.grade ? <GradeBadge grade={row.grade} /> : null}
      </div>
      <div className="pointer-events-none relative mt-2 flex items-center gap-2">
        <LeaderMark row={row} />
        <span className="min-w-0">
          <span className="block truncate text-body font-medium text-fg">{row.name}</span>
          <span className="block text-caption text-fg-muted">{row.matchupLabel}</span>
        </span>
      </div>
      <p className="pointer-events-none relative mt-2 flex items-center gap-2 truncate text-label text-fg">
        <span className="truncate">{row.propLabel}</span>
        <LeaderEdge row={row} window={window} />
      </p>
      <div className="relative mt-2 flex items-center justify-between gap-2">
        <span className="pointer-events-none flex items-center gap-2">
          <LeaderStreak results={row.lastFive} />
          {rate !== null && record ? (
            <span className="font-mono text-label tabular-nums text-fg">{formatPercent(rate)} ({record.hits}/{record.sample})</span>
          ) : null}
        </span>
        <span className="relative z-10">
          <LeaderPrice league={league} row={row} />
        </span>
      </div>
    </article>
  );
}
