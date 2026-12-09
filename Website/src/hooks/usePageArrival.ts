"use client";

import { useEffect, useRef, type RefObject } from "react";

const ARRIVAL_MS = 150;

/**
 * Fades the page area in when another page arrives in it, so a tab switch
 * reads as a change rather than a cut. Not on the first page, and not when
 * the system asks for less motion.
 */
export function usePageArrival(ref: RefObject<HTMLElement | null>, page: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ARRIVAL_MS, easing: "ease-out" });
  }, [ref, page]);
}
