"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { BOARD_BATCH, batchThrough, type BoardList, type BoardProp } from "@/lib/research/broadcast/boardProps";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { scrollerOf } from "@/lib/listScroll";

/** Where the reader left the board. */
export interface BoardPlace {
  view: string;
  top: number;
  count: number;
  unfolded: boolean;
}

/**
 * Draws the board's rows a batch at a time as the end comes near, and puts
 * the reader back where he left the same rows for a chart.
 */
export function useBoardRows({ list, view, place }: { list: BoardList; view: string; place: RefObject<BoardPlace | null> }, root: RefObject<HTMLElement | null>) {
  const [kept] = useState(() => (place.current?.view === view ? place.current : null));
  const [state, setState] = useState({ view, count: kept?.count ?? BOARD_BATCH, unfolded: kept?.unfolded ?? false });
  if (state.view !== view) setState({ view, count: BOARD_BATCH, unfolded: false });
  const { count, unfolded } = state.view === view ? state : { count: BOARD_BATCH, unfolded: false };
  const all = useMemo<readonly BoardProp[]>(() => (unfolded ? [...list.shown, ...list.folded] : list.shown), [list, unfolded]);
  const total = all.length;

  const more = useCallback(() => setState((now) => ({ ...now, count: now.count + BOARD_BATCH })), []);
  const reach = useCallback((index: number) => setState((now) => (index < now.count ? now : { ...now, count: batchThrough(index) })), []);
  const fold = () => setState((now) => ({ ...now, unfolded: !now.unfolded }));

  useLocateStandOut((targets, event) => {
    const index = list.shown.findIndex((row) => standOutTargets.boardProp(row.id, row.on) === targets[0]);
    if (index < count) return;
    event.preventDefault();
    reach(index);
  });

  const latest = useRef({ view, count, unfolded });
  useLayoutEffect(() => {
    latest.current = { view, count, unfolded };
  });
  useLayoutEffect(() => {
    const scroller = scrollerOf(root.current);
    if (!scroller) return;
    let top = kept?.top ?? 0;
    if (kept) scroller.scrollTop = top;
    // The page's own scroll memory runs after this, so the place is set once more.
    let frame = requestAnimationFrame(() => {
      if (kept) scroller.scrollTop = top;
      else top = scroller.scrollTop;
      frame = 0;
    });
    const track = () => {
      if (!frame) top = scroller.scrollTop;
    };
    scroller.addEventListener("scroll", track, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", track);
      place.current = { ...latest.current, top };
      // The chart that takes the board's place starts at its top.
      scroller.scrollTop = 0;
    };
  }, [root, place, kept]);

  // New rows start from their top.
  const seen = useRef(view);
  useLayoutEffect(() => {
    if (seen.current === view) return;
    seen.current = view;
    const scroller = scrollerOf(root.current);
    if (scroller) scroller.scrollTop = 0;
  }, [root, view]);

  /** The rows to draw, far enough down to include the one the arrow keys reached. */
  const through = (at: number) => {
    const drawn = all.slice(0, Math.max(count, batchThrough(at)));
    return { drawn, left: total - drawn.length };
  };

  return { all, through, more, unfolded, fold };
}
