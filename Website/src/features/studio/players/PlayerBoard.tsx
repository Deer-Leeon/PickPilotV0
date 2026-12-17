"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { PropRosterControls } from "@/components/research/players/PropRosterBody";
import { EmptyState } from "@/components/ui/EmptyState";
import { SideScroller } from "@/components/ui/SideScroller";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { BOARD_CATS, topPerformers, visibleBoard } from "@/lib/research/broadcast/playerBoard";
import type { PropCategory, PropSort } from "@/lib/research/broadcast/propQueue";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { Performer, PlayerBoardRow, WIDE } from "./PlayerBoardRow";

/** Tonight's board: the best hit rates, then one row per player on the stat the chip names. */
export function PlayerBoard({
  rows,
  query,
  category,
  sort,
  onQuery,
  onCategory,
  onSort,
  onSelect,
  hrefFor,
}: {
  rows: readonly BoardRow[];
  query: string;
  category: PropCategory;
  sort: PropSort;
  onQuery: (query: string) => void;
  onCategory: (category: PropCategory) => void;
  onSort: (sort: PropSort) => void;
  /** Opens that player on the night already loaded. */
  onSelect: (playerId: string) => void;
  /** The same player, so a click still opens him when the handler is not attached. */
  hrefFor: (playerId: string) => string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shown = visibleBoard(rows, query, "ALL", "slate");
  const gradeRank = useMemo(() => ranks(rows, query, "grade"), [rows, query]);
  const rateRank = useMemo(() => ranks(rows, query, "hitRate"), [rows, query]);
  const performers = useMemo(
    () => BOARD_CATS.map((cat) => ({ cat, rows: topPerformers(visibleBoard(rows, query, cat, "slate")) })),
    [rows, query],
  );
  // Back and a shared link move the checks. A click has already moved them.
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    for (const [filter, value] of [
      ["cat", category],
      ["sort", sort],
    ] as const) {
      const input = node.querySelector<HTMLInputElement>(`input[data-filter="${filter}"][value="${value}"]`);
      if (input && !input.checked) input.checked = true;
    }
  }, [category, sort]);
  return (
    <div ref={root} className="player-board flex flex-col pb-4">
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
      {performers.some((set) => set.rows.length > 0) ? (
        performers.map((set) => (
          <section key={set.cat} aria-label="Top performers" className="board-performers" data-stat={set.cat}>
            {set.rows.length > 0 ? (
              <>
                <h2 className="px-3 text-label font-semibold text-fg-muted">Top performers</h2>
                <SideScroller resetKey={`${set.cat}:${query}`}>
                  <ul className="flex w-max items-stretch gap-2 px-3 py-2">
                    {set.rows.map((row) => (
                      <li key={row.id} {...flashKey(standOutTargets.player(row.id))}>
                        <Performer row={row} href={hrefFor(row.id)} onSelect={() => onSelect(row.id)} />
                      </li>
                    ))}
                  </ul>
                </SideScroller>
              </>
            ) : null}
          </section>
        ))
      ) : null}
      {shown.length === 0 ? (
        <EmptyState className="mx-3 mt-3 rounded-xl bg-card" title="No matching players" description="Try another name." />
      ) : (
        <div className="mt-1">
          <div className={cn("px-3 py-2 text-caption font-medium text-fg-subtle", WIDE)}>
            <span>Player</span>
            <span className="text-center">L10</span>
            <span className="text-center">Line</span>
            <span className="text-center">Hit rate</span>
            <span className="text-center">DEF</span>
          </div>
          <ul className="board-list">
            {shown.map((row) => (
              <PlayerBoardRow key={row.id} row={row} href={hrefFor(row.id)} onSelect={() => onSelect(row.id)} style={rowOrder(row.id, gradeRank, rateRank)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ranks(rows: readonly BoardRow[], query: string, sort: PropSort): Map<PropCategory, Map<string, number>> {
  return new Map(BOARD_CATS.map((cat) => [cat, new Map(visibleBoard(rows, query, cat, sort).map((row, index) => [row.id, index]))]));
}

function rowOrder(id: string, grades: Map<PropCategory, Map<string, number>>, rates: Map<PropCategory, Map<string, number>>): CSSProperties {
  const style: Record<string, number> = {};
  for (const cat of BOARD_CATS) {
    style[`--g-${cat}`] = grades.get(cat)?.get(id) ?? 0;
    style[`--r-${cat}`] = rates.get(cat)?.get(id) ?? 0;
  }
  return style as CSSProperties;
}
