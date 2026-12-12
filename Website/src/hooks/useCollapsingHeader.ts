"use client";

import { useEffect, useState, type RefObject } from "react";
import { initialHeaderState, nextHeaderState, resizedHeaderState } from "@/lib/headerCollapse";

/**
 * Whether a header row above `scroller` should fold: after a scroll down it
 * folds, after a scroll up it opens (`lib/headerCollapse.ts`). Reads once per
 * frame. A change in the area's height (the fold itself) starts a new run of
 * scrolling rather than counting as one. Off, it always answers false.
 */
export function useCollapsingHeader(scroller: RefObject<HTMLElement | null> | undefined, { enabled, rowHeight }: { enabled: boolean; rowHeight: number }): boolean {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const box = scroller?.current;
    if (!enabled || !box) return;
    const read = () => ({ top: box.scrollTop, height: box.clientHeight, scrollHeight: box.scrollHeight });
    let state = initialHeaderState(read(), rowHeight);
    let frame = requestAnimationFrame(() => setCollapsed(state.collapsed));
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        state = nextHeaderState(state, read(), { rowHeight });
        setCollapsed(state.collapsed);
      });
    };
    const resize = new ResizeObserver(() => {
      state = resizedHeaderState(state, read());
    });
    resize.observe(box);
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      box.removeEventListener("scroll", onScroll);
      setCollapsed(false);
    };
  }, [scroller, enabled, rowHeight]);

  return enabled && collapsed;
}
