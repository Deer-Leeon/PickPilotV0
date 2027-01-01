"use client";

import { useState } from "react";
import type { SlateHit } from "@/lib/search/slateSearch";
import { hitHinted, useSearchKeys } from "../search/useSearchKeys";
import type { PlayersColumnModel } from "../usePlayersColumn";

export type MenuName = "stat" | "games";

/**
 * What one copy of the column is doing: which menu is open in place, whether
 * the search has focus and which result is highlighted. The header and the
 * list share it, since a phone sheet draws them apart.
 */
export function useColumnBody(column: PlayersColumnModel, { sheet = false, touch = false, onDone }: { sheet?: boolean; touch?: boolean; onDone?: () => void } = {}) {
  const { search } = column;
  const [menu, setMenu] = useState<MenuName | null>(null);
  const [focused, setFocused] = useState(false);
  const results = search.results;
  const showRecent = focused && !results && !menu && search.recent.length > 0;
  const items: readonly SlateHit[] = menu ? [] : results ? results.sections.flatMap((section) => section.hits) : showRecent ? search.recent : [];
  const keys = useSearchKeys({
    query: search.query,
    setQuery: (query) => {
      setMenu(null);
      search.setQuery(query);
    },
    items,
    start: results && !touch && (!search.held || focused) ? 0 : -1,
    quiet: Boolean(results),
    shortcuts: !sheet,
    focused,
    setFocused: (next) => {
      setFocused(next);
      if (next) {
        setMenu(null);
        search.load();
      }
    },
    onWarm: search.warm,
    hinted: hitHinted,
    onPick: (hit) => {
      // A game on this night opens in the list, so the sheet stays for choosing a player.
      if (hit.kind === "player" || hit.date !== column.games[0]?.game.date) onDone?.();
      search.pick(hit);
    },
  });
  return {
    ...keys,
    column,
    sheet,
    menu,
    setMenu,
    showRecent,
    select: (playerId: string) => {
      onDone?.();
      column.select(playerId);
    },
  };
}

export type ColumnBodyModel = ReturnType<typeof useColumnBody>;
