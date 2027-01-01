"use client";

import { useMemo } from "react";
import type { PropsParams } from "@/components/research/players/propsParams";
import type { StatId } from "@/data/types";
import { holdOrder, keptQuery, keptResults, MORE_RESULTS, readSlateQuery, typedStat, withoutStat } from "@/lib/search/keptSearch";
import type { SlateHit, SlateResults } from "@/lib/search/slateSearch";
import { useHeldSearch } from "./heldSearch";
import { usePlayersSearch, type PlayersSearch, type SearchPatch, type SearchSource } from "./usePlayersSearch";

export interface ColumnSearch extends PlayersSearch {
  /** Null while nothing is typed. */
  results: SlateResults | null;
  /** The stat typed in the query. */
  typed: StatId | null;
  /** Whether a player was opened from these results. */
  held: boolean;
  /** The address change that takes the typed stat out of the query. */
  consume: { q?: string | null };
  /** How many more results the next press shows. */
  more: number;
  showMore: () => void;
  /** The address change that opens a result and keeps the search. */
  patchFor: (hit: SlateHit) => SearchPatch;
}

/** The column's search, kept in `?q=`. Opening a player leaves it in place. */
export function useColumnSearch(source: SearchSource, { query, setParams }: PropsParams): ColumnSearch {
  const { index, context, offered } = source;
  const held = useHeldSearch((store) => store.held);
  const more = useHeldSearch((store) => store.more);
  const hold = useHeldSearch((store) => store.hold);
  const showMore = useHeldSearch((store) => store.showMore);
  const extra = more.query === query ? more.extra : 0;
  const parsed = useMemo(() => (query.trim() ? readSlateQuery(index, query, context.today) : null), [index, query, context.today]);
  const typed = typedStat(parsed, offered);
  const results = useMemo(() => (query.trim() ? keptResults(index, query, { ...context, offered }, extra, held) : null), [index, query, context, offered, extra, held]);

  const kept = (hit: SlateHit) => (parsed ? keptQuery(typed ? parsed : { ...parsed, chips: parsed.chips.filter((chip) => chip.kind !== "stat") }, query, hit.date !== index.date) : null);
  const patchFor = (hit: SlateHit): SearchPatch => {
    const patch = source.patchFor(hit);
    if (hit.kind !== "player" || !parsed) return patch;
    return { ...patch, q: kept(hit) };
  };
  const search = usePlayersSearch(source, {
    query,
    setQuery: (next) => {
      if (held) hold(null);
      void setParams({ q: next.trim() ? next : null });
    },
    patchFor,
  });
  const count = Math.min(MORE_RESULTS, results?.hidden ?? 0);
  return {
    ...search,
    pick: (hit) => {
      if (hit.kind === "player" && results) hold(holdOrder(kept(hit) ?? query, index.date, results), extra);
      search.pick(hit);
    },
    results,
    typed,
    held: held !== null && held.query === query,
    consume: typed && parsed ? { q: withoutStat(parsed) } : {},
    more: count,
    showMore: () => showMore(query, extra + MORE_RESULTS),
    patchFor,
  };
}
