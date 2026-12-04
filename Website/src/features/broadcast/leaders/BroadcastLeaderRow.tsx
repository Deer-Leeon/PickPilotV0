"use client";

import Link from "next/link";
import { GradeBadge } from "@/components/ui/Badge";
import type { LeaderRow } from "@/data/types";
import { cn } from "@/lib/cn";
import { leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { LeaderMark, LeaderPrice, LeaderRate, LeaderStreak, leaderBadge, useLeaderResearchHref } from "./BroadcastLeaderBits";

/**
 * Where each cell sits. Below @3xl a row stacks inside the list's three
 * columns: the name and grade, then the prop and price, then the form and
 * rate. From @3xl every cell drops into its own column, in page order.
 */
const PLACE = {
  rank: "col-start-1 row-start-1",
  name: "col-start-2 row-start-1",
  grade: "col-start-3 row-start-1 justify-self-end @3xl:justify-self-center",
  prop: "col-start-2 row-start-2",
  price: "col-start-3 row-start-2 justify-self-end",
  form: "col-start-2 row-start-3",
  rate: "col-start-3 row-start-3 justify-self-end @3xl:justify-self-start",
} as const;

const RESET = "@3xl:col-start-auto @3xl:row-start-auto";

/** One leader. The name opens the research behind it across the whole row; the price, which saves the pick, sits above that link. */
export function BroadcastLeaderRow({
  league,
  rank,
  row,
  matchup,
  window,
  active,
}: {
  league: string;
  rank: number;
  row: LeaderRow;
  /** The game it belongs to, as the context bar names it. */
  matchup: string;
  window: LeaderWindow;
  /** Picked with the arrow keys. */
  active: boolean;
}) {
  const href = useLeaderResearchHref(league)(row);
  const badge = leaderBadge(row);
  return (
    <li
      id={`leader-row-${row.id}`}
      {...flashKey(standOutTargets.leader(row.id))}
      className={cn(
        "relative col-span-full grid grid-cols-subgrid items-center gap-y-2 rounded-lg px-3 py-2.5 transition @3xl:gap-y-0 @3xl:py-1.5",
        active ? "bg-accent-soft" : "hover:bg-tint",
      )}
    >
      <span className={cn("font-mono text-label text-fg-muted", PLACE.rank, RESET)}>#{rank}</span>
      <span className={cn("flex min-w-0 items-center gap-2", PLACE.name, RESET)}>
        <LeaderMark row={row} />
        <span className="min-w-0">
          <Link href={href} className="block wrap-break-word text-label font-medium text-fg after:absolute after:inset-0 after:rounded-lg">
            {row.name}
            {badge ? <span className="font-normal text-fg-muted"> {badge}</span> : null}
          </Link>
          <span className="block text-caption text-fg-muted @5xl:hidden">{matchup}</span>
        </span>
      </span>
      <span className="hidden whitespace-nowrap text-label text-fg-muted @5xl:block">{matchup}</span>
      <span className={cn("min-w-0 text-label text-fg", PLACE.prop, RESET)}>{row.propLabel}</span>
      <span className={cn(PLACE.form, RESET)}>
        <LeaderStreak results={row.lastFive} />
      </span>
      <span className={cn("min-w-0", PLACE.rate, RESET)}>{leaderWindowRecord(row, window) ? <LeaderRate row={row} window={window} /> : null}</span>
      <span className={cn("relative z-10 flex", PLACE.price, RESET)}>
        <LeaderPrice league={league} row={row} />
      </span>
      <span className={cn("flex", PLACE.grade, RESET)}>{row.grade ? <GradeBadge grade={row.grade} /> : null}</span>
    </li>
  );
}
