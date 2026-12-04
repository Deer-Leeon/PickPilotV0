"use client";

import { useEffect } from "react";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import type { LeaderWindow, RankedLeader } from "@/lib/research/leaders";
import { BroadcastLeaderRow } from "./BroadcastLeaderRow";

/**
 * One column template for the header and every row, which take it over with
 * subgrid. It follows the page's width, not the screen's: below @3xl a row
 * stacks in three columns, from @3xl it is one line, and from @5xl the
 * matchup gets a column of its own.
 */
const COLUMNS = cn(
  "grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3",
  "@3xl:grid-cols-[auto_minmax(0,1.25fr)_minmax(0,1fr)_auto_minmax(7rem,auto)_auto_auto]",
  "@5xl:grid-cols-[auto_minmax(0,1.5fr)_auto_minmax(0,1fr)_auto_minmax(7rem,auto)_auto_auto]",
);

/** The same ranked list as the podium, one row per leader. From @3xl it scrolls inside the page; below, the page scrolls as one. */
export function BroadcastLeadersTable({
  league,
  leaders,
  games,
  window,
  activeId,
}: {
  league: string;
  leaders: readonly RankedLeader[];
  games: readonly { id: string; label: string }[];
  window: LeaderWindow;
  activeId: string | null;
}) {
  useEffect(() => {
    if (!activeId) return;
    document.getElementById(`leader-row-${activeId}`)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  return (
    <div className={cn("grid content-start rounded-lg bg-card p-1 @3xl:min-h-0 @3xl:flex-1 @3xl:overflow-y-auto", COLUMNS)}>
      <div className="sticky top-0 z-20 col-span-full hidden h-9 grid-cols-subgrid items-center bg-card px-3 text-caption text-fg-muted @3xl:grid">
        <span>Rank</span>
        <span>Player or team</span>
        <span className="hidden @5xl:block">Matchup</span>
        <span>Prop line</span>
        <span>
          <Term {...explain("L5")}>Last 5</Term>
        </span>
        <span>
          <Term {...explain("HIT_RATE")} />
        </span>
        <span>Price</span>
        <span className="text-center">
          <Term {...explain("GRADE")} />
        </span>
      </div>
      <ol className="col-span-full grid grid-cols-subgrid gap-y-1">
        {leaders.map(({ rank, row }) => (
          <BroadcastLeaderRow
            key={row.id}
            league={league}
            rank={rank}
            row={row}
            matchup={row.kind === "team" && row.matchupLabel !== "Game total" ? games.find((game) => game.id === row.gameId)?.label ?? row.matchupLabel : row.matchupLabel}
            window={window}
            active={row.id === activeId}
          />
        ))}
      </ol>
    </div>
  );
}
