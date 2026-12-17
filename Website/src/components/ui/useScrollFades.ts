"use client";

import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { cn } from "@/lib/cn";

interface Edges {
  before: boolean;
  after: boolean;
}

const NONE: Edges = { before: false, after: false };

/** Which sides have more to scroll to, keeping the old object when nothing changed. */
function edges(was: Edges, element: HTMLElement): Edges {
  const before = element.scrollLeft > 1;
  const after = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
  return was.before === before && was.after === after ? was : { before, after };
}

/** The width of `fade-start` and `fade-end` in `globals.css`, in rem. */
const FADE_REM = 1.5;

/**
 * Scrolls a sideways row just far enough to show its item matching
 * `selector` (the selected tab, the current page) clear of the fades, on load
 * and whenever `key` changes. `update` is the row's `useScrollFades` update.
 */
export function useKeepInRow(ref: RefObject<HTMLElement | null>, selector: string, key: unknown, update: () => void) {
  useLayoutEffect(() => {
    const row = ref.current;
    const item = row?.querySelector<HTMLElement>(selector);
    if (!row || !item) return;
    const fade = FADE_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const box = row.getBoundingClientRect();
    const edge = item.getBoundingClientRect();
    if (edge.left < box.left + fade) row.scrollLeft -= box.left + fade - edge.left;
    else if (edge.right > box.right - fade) row.scrollLeft += edge.right - (box.right - fade);
    update();
  }, [ref, selector, key, update]);
}

/**
 * Fades the sides of a sideways scroller that have more to show. Spread
 * `fades` on the scroller's class and call `update` from its scroll handler
 * and after moving it by hand; size changes are picked up on their own.
 * With `fadeStart` off only the end fades, for a row whose start is covered
 * by a pinned first column.
 */
export function useScrollFades(ref: RefObject<HTMLElement | null>, { fadeStart = true }: { fadeStart?: boolean } = {}) {
  const [more, setMore] = useState<Edges>(NONE);

  const update = useCallback(() => {
    const element = ref.current;
    if (!element || getComputedStyle(element).visibility === "hidden") return;
    setMore((was) => edges(was, element));
  }, [ref]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [ref, update]);

  return { update, fades: cn(fadeStart && more.before && "fade-start", more.after && "fade-end") };
}
