"use client";

import { cn } from "@/lib/cn";
import { COLUMN_WIDTH } from "../ColumnOdds";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnHeader } from "./ColumnHeader";
import { ColumnList } from "./ColumnList";
import { useColumnBody } from "./useColumnBody";

/**
 * The night's games and their players beside the board and the chart, from a 48rem page.
 * It stays mounted while the chart changes, so the list keeps
 * its place. Below that width `ColumnSheet` holds the same content.
 */
export function PlayersColumn({ column }: { column: PlayersColumnModel }) {
  const body = useColumnBody(column);
  return (
    <aside aria-label="Games and players" data-players-column="" className={cn("hidden shrink-0 flex-col bg-card @3xl/page:flex", COLUMN_WIDTH)}>
      <ColumnHeader body={body} />
      <ColumnList body={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" />
    </aside>
  );
}
