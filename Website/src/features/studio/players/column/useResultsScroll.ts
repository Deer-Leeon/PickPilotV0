"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { useHeldSearch } from "../search/heldSearch";
import { keepInView, scrollerOf } from "@/lib/listScroll";

/** Keeps the results where they were while the reader moves between them. */
export function useResultsScroll(list: RefObject<HTMLElement | null>, { query, playerId, shown }: { query: string; playerId: string | null; shown: boolean }) {
  const seen = useRef<{ query: string; playerId: string | null } | null>(null);
  useLayoutEffect(() => {
    const root = list.current;
    const scroller = scrollerOf(root);
    if (!shown || !root || !scroller) {
      seen.current = null;
      return;
    }
    const store = useHeldSearch.getState();
    const before = seen.current;
    seen.current = { query, playerId };
    const holding = store.held?.query === query;
    const moved = before ? before.playerId !== playerId : holding;
    if (before && before.query !== query && !holding) scroller.scrollTop = 0;
    else if (!before) scroller.scrollTop = store.scroll.query === query ? store.scroll.top : 0;
    else if (holding && before.query !== query) scroller.scrollTop = store.scroll.top;
    if (moved) keepInView(root.querySelector<HTMLElement>('[data-search-hit][aria-current="true"]'));
    const remember = () => useHeldSearch.setState({ scroll: { query, top: scroller.scrollTop } });
    remember();
    scroller.addEventListener("scroll", remember, { passive: true });
    return () => scroller.removeEventListener("scroll", remember);
  }, [list, query, playerId, shown]);
}
