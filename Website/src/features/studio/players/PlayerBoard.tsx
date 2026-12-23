"use client";

import { useMemo, type ReactNode } from "react";
import { PropRosterControls } from "@/components/research/players/PropRosterBody";
import { EmptyState } from "@/components/ui/EmptyState";
import { SideScroller } from "@/components/ui/SideScroller";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { topPerformers, visibleBoard } from "@/lib/research/broadcast/playerBoard";
import type { PropCategory, PropSort } from "@/lib/research/broadcast/propQueue";
import { useStarted } from "@/hooks/useStarted";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { Performer, PlayerBoardRow, BOARD_COLUMNS } from "./PlayerBoardRow";

/** Rows in the first HTML, several screens of them. The rest follow once the page has started. */
const FIRST_ROWS = 40;

/** Tonight's board: the best hit rates, then one row per player on the stat the chip names. */
export function PlayerBoard({
  rows,
  age,
  query,
  category,
  sort,
  onQuery,
  onCategory,
  onSort,
  onSelect,
  onWarm,
  hrefFor,
}: {
  rows: readonly BoardRow[];
  /** How long ago the lines were confirmed. */
  age: ReactNode;
  query: string;
  category: PropCategory;
  sort: PropSort;
  onQuery: (query: string) => void;
  onCategory: (category: PropCategory) => void;
  onSort: (sort: PropSort) => void;
  /** Opens that player on the night already loaded. */
  onSelect: (playerId: string) => void;
  /** Loads that player's research before he is opened. */
  onWarm: (playerId: string) => void;
  /** The same player, so a click still opens him when the handler is not attached. */
  hrefFor: (playerId: string) => string;
}) {
  const shown = useMemo(() => visibleBoard(rows, query, category, sort), [rows, query, category, sort]);
  const started = useStarted();
  const performers = useMemo(() => topPerformers(visibleBoard(rows, query, category, "slate")), [rows, query, category]);
  return (
    <div className="flex flex-col pb-4">
      <PropRosterControls
        game={null}
        side="both"
        query={query}
        category={category}
        sort={sort}
        onQuery={onQuery}
        onCategory={onCategory}
        onSort={onSort}
        onSide={() => undefined}
        brief
      />
      {age}
      {performers.length > 0 ? (
        // From 1280px the side card lists the top performers.
        <section aria-label="Top performers" className="xl:hidden">
          <h2 className="px-3 text-label font-semibold text-fg-muted">Top performers</h2>
          <SideScroller resetKey={`${category}:${query}`}>
            <ul className="flex w-max items-stretch gap-2 px-3 py-2">
              {performers.map((row) => (
                <li key={row.id} {...flashKey(standOutTargets.player(row.id))}>
                  <Performer row={row} href={hrefFor(row.id)} onSelect={() => onSelect(row.id)} />
                </li>
              ))}
            </ul>
          </SideScroller>
        </section>
      ) : null}
      {shown.length === 0 ? (
        <EmptyState className="mx-3 mt-3 rounded-xl bg-card" title="No matching players" description="Try another name." />
      ) : (
        <div className="mt-1">
          <div className={cn("hidden gap-x-3 px-3 py-2 text-caption font-medium text-fg-subtle @3xl:grid", BOARD_COLUMNS)}>
            <span className="col-span-2">Player</span>
            <span className="text-center">L10</span>
            <span className="text-center">Line</span>
            <span className="text-center">Hit rate</span>
            <span className="text-center">DEF</span>
          </div>
          <ul className="flex flex-col">
            {(started ? shown : shown.slice(0, FIRST_ROWS)).map((row) => (
              <PlayerBoardRow key={row.id} row={row} href={hrefFor(row.id)} onSelect={() => onSelect(row.id)} onWarm={() => onWarm(row.id)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
